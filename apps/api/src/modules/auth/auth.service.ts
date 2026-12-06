import * as argon2 from "argon2";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { Prisma, PrismaClient } from "@prisma/client";
import { HttpException } from "@nestjs/common";
import { Injectable } from "@nestjs/common";
import { SignJWT, jwtVerify } from "jose";
import { AUTH_POLICY, normalizeEmail, requireAuthConfig, validatePassword } from "./auth.config";
import { PinoLogger } from "nestjs-pino";
import { EmailService } from "../email/email.service";
import {
  generateOtp,
  otpDigest,
  otpMatches,
  otpSecret,
  OTP_COOLDOWN_MS,
  OTP_HOUR_MS,
  OTP_LIFETIME_MS,
  OTP_MAX_ATTEMPTS,
  OTP_MAX_RESENDS,
} from "./otp";

const hashToken = (value: string) => createHash("sha256").update(value).digest("hex");
const token = () => randomBytes(32).toString("base64url");
const enumerationFloor = async (startedAt: number): Promise<void> => {
  const remaining = 50 - (Date.now() - startedAt);
  if (remaining > 0) await new Promise<void>((resolve) => setTimeout(resolve, remaining));
};

export class AuthError extends HttpException {
  constructor(
    readonly code: string,
    status = 400,
    cause?: unknown,
  ) {
    super({ error: code }, status, { cause });
  }
}

@Injectable()
export class AuthService {
  constructor(
    private readonly db: PrismaClient,
    private readonly emailService: EmailService,
    private readonly logger?: PinoLogger,
  ) {
    this.logger?.setContext("AuthService");
  }
  private async securityEvent(
    userId: string | undefined,
    eventType: string,
    outcome: "success" | "failure" | "blocked",
  ): Promise<void> {
    await this.db.authSecurityEvent.create({
      data: { ...(userId ? { userId } : {}), eventType, outcome },
    });
    const level = outcome === "success" ? "info" : outcome === "blocked" ? "warn" : "warn";
    this.logger?.[level](
      { event: `auth.${eventType}`, outcome, userId: userId ? "[redacted]" : undefined },
      `authentication ${outcome}`,
    );
  }
  async recordSecurityEvent(
    userId: string | undefined,
    eventType: string,
    outcome: "success" | "failure" | "blocked",
  ): Promise<void> {
    await this.securityEvent(userId, eventType, outcome);
  }

  async register(emailInput: string, password: string): Promise<void> {
    this.logger?.debug({ event: "auth.registration.started" }, "registration started");
    const email = normalizeEmail(emailInput);
    try {
      validatePassword(password);
    } catch (error) {
      this.logger?.warn(
        {
          err: error,
          event: "auth.registration.rejected",
          errorMessage: error instanceof Error ? error.message : String(error),
        },
        "registration rejected",
      );
      throw new AuthError("invalid_password");
    }
    const existing = await this.db.userIdentity.findUnique({
      where: { provider_providerSubject: { provider: "email", providerSubject: email } },
    });
    if (existing) {
      await this.recoverRegistration(email, existing.verifiedAt);
      await enumerationFloor(Date.now());
      return;
    }
    const userId = randomUUID();
    const raw = generateOtp();
    const challengeId = randomUUID();
    otpSecret();
    try {
      await this.db.$transaction(async (tx) => {
        const user = await tx.user.create({ data: { id: userId, status: "active" } });
        await tx.userIdentity.create({
          data: {
            userId: user.id,
            provider: "email",
            providerSubject: email,
            verifiedAt: new Date(0),
          },
        });
        await tx.userCredential.create({
          data: {
            userId: user.id,
            passwordHash: await argon2.hash(password, { type: argon2.argon2id }),
          },
        });
        await tx.authVerificationToken.create({
          data: {
            id: challengeId,
            userId: user.id,
            tokenHash: otpDigest(user.id, challengeId, raw),
            purpose: "email_verification",
            expiresAt: new Date(Date.now() + OTP_LIFETIME_MS),
            lastSentAt: new Date(),
          },
        });
        await tx.authSecurityEvent.create({
          data: { userId: user.id, eventType: "registration", outcome: "success" },
        });
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        const concurrent = await this.db.userIdentity.findUnique({
          where: { provider_providerSubject: { provider: "email", providerSubject: email } },
        });
        if (concurrent) {
          await this.recoverRegistration(email, concurrent.verifiedAt);
          return;
        }
      }
      throw error;
    }
    try {
      this.logger?.debug({ event: "auth.registration.send" }, "sending registration email");
      await this.emailService.send({ to: email, purpose: "verification", token: raw });
    } catch {
      /* EmailService logs the delivery failure; the public response stays enumeration-safe. */
    }
  }

  private async recoverRegistration(email: string, verifiedAt: Date): Promise<void> {
    if (verifiedAt.getTime() !== 0) return;
    try {
      await this.resendVerification(email);
    } catch (error) {
      if (!(error instanceof AuthError && error.code === "email_delivery_failed")) throw error;
    }
  }

  async verifyEmail(raw: string, emailInput?: string): Promise<void> {
    if (emailInput && /^\d{6}$/.test(raw)) {
      const startedAt = Date.now();
      const email = normalizeEmail(emailInput);
      const identity = await this.db.userIdentity.findUnique({
        where: { provider_providerSubject: { provider: "email", providerSubject: email } },
      });
      if (!identity) {
        await enumerationFloor(startedAt);
        throw new AuthError("invalid_or_expired_otp");
      }
      const outcome = await this.db.$transaction(async (tx) => {
        await tx.$queryRaw(
          Prisma.sql`select pg_advisory_xact_lock(hashtext(${identity.userId}))::text as lock`,
        );
        const recentAttempts = await tx.authVerificationToken.findMany({
          where: {
            userId: identity.userId,
            purpose: "email_verification",
            lastSentAt: { gte: new Date(Date.now() - OTP_HOUR_MS) },
          },
          select: { failedAttempts: true },
        });
        if (
          recentAttempts.reduce((sum, challenge) => sum + challenge.failedAttempts, 0) >=
          OTP_MAX_ATTEMPTS
        )
          return "locked";
        const latest = await tx.authVerificationToken.findFirst({
          where: {
            userId: identity.userId,
            purpose: "email_verification",
            lastSentAt: { not: null },
            invalidatedAt: null,
            consumedAt: null,
          },
          orderBy: { createdAt: "desc" },
        });
        if (
          !latest ||
          !latest.lastSentAt ||
          latest.expiresAt <= new Date() ||
          latest.failedAttempts >= OTP_MAX_ATTEMPTS
        )
          return "expired";
        if (!otpMatches(latest.tokenHash, otpDigest(identity.userId, latest.id, raw))) {
          await tx.authVerificationToken.update({
            where: { id: latest.id },
            data: { failedAttempts: { increment: 1 } },
          });
          return latest.failedAttempts + 1 >= OTP_MAX_ATTEMPTS ? "locked" : "invalid";
        }
        await tx.authVerificationToken.update({
          where: { id: latest.id },
          data: { consumedAt: new Date() },
        });
        await tx.userIdentity.updateMany({
          where: { userId: identity.userId, provider: "email" },
          data: { verifiedAt: new Date() },
        });
        return "verified";
      });
      if (outcome !== "verified") {
        await enumerationFloor(startedAt);
        throw new AuthError("invalid_or_expired_otp");
      }
      await this.securityEvent(identity.userId, "email_verification", "success");
      return;
    }
    if (/^\d{6}$/.test(raw)) throw new AuthError("invalid_or_expired_otp");
    const record = await this.db.authVerificationToken.findFirst({
      where: {
        tokenHash: hashToken(raw),
        purpose: "email_verification",
        consumedAt: null,
        expiresAt: { gt: new Date() },
        invalidatedAt: null,
        lastSentAt: null,
      },
    });
    if (!record?.userId) {
      await this.securityEvent(undefined, "email_verification", "failure");
      throw new AuthError("invalid_or_expired_token");
    }
    await this.db.$transaction(async (tx) => {
      const consumed = await tx.authVerificationToken.updateMany({
        where: { id: record.id, consumedAt: null, invalidatedAt: null },
        data: { consumedAt: new Date() },
      });
      if (consumed.count !== 1) throw new AuthError("invalid_or_expired_token");
      await tx.userIdentity.updateMany({
        where: { userId: record.userId!, provider: "email" },
        data: { verifiedAt: new Date() },
      });
    });
    await this.securityEvent(record.userId, "email_verification", "success");
  }

  async resendVerification(emailInput: string): Promise<void> {
    const startedAt = Date.now();
    const email = normalizeEmail(emailInput);
    const identity = await this.db.userIdentity.findUnique({
      where: { provider_providerSubject: { provider: "email", providerSubject: email } },
    });
    if (!identity || identity.verifiedAt.getTime() !== 0) {
      await enumerationFloor(startedAt);
      return;
    }
    const raw = generateOtp();
    const challengeId = randomUUID();
    otpSecret();
    const issued = await this.db.$transaction(async (tx) => {
      await tx.$queryRaw(
        Prisma.sql`select pg_advisory_xact_lock(hashtext(${identity.userId}))::text as lock`,
      );
      const since = new Date(Date.now() - OTP_HOUR_MS);
      const recent = await tx.authVerificationToken.findMany({
        where: {
          userId: identity.userId,
          purpose: "email_verification",
          lastSentAt: { gte: since },
        },
        orderBy: { lastSentAt: "desc" },
      });
      if (recent[0]?.lastSentAt && Date.now() - recent[0].lastSentAt.getTime() < OTP_COOLDOWN_MS)
        return false;
      const resendCount = Math.max(0, ...recent.map((item) => item.resendCount));
      if (
        resendCount >= OTP_MAX_RESENDS ||
        recent.reduce((sum, item) => sum + item.failedAttempts, 0) >= OTP_MAX_ATTEMPTS
      )
        return false;
      await tx.authVerificationToken.updateMany({
        where: {
          userId: identity.userId,
          purpose: "email_verification",
          lastSentAt: { not: null },
          consumedAt: null,
          invalidatedAt: null,
        },
        data: { invalidatedAt: new Date() },
      });
      await tx.authVerificationToken.create({
        data: {
          id: challengeId,
          userId: identity.userId,
          tokenHash: otpDigest(identity.userId, challengeId, raw),
          purpose: "email_verification",
          expiresAt: new Date(Date.now() + OTP_LIFETIME_MS),
          lastSentAt: new Date(),
          resendCount: resendCount + 1,
        },
      });
      return true;
    });
    if (!issued) {
      await enumerationFloor(startedAt);
      return;
    }
    try {
      await this.emailService.send({ to: email, purpose: "verification", token: raw });
    } catch (error) {
      throw new AuthError("email_delivery_failed", 503, error);
    }
    await this.securityEvent(identity.userId, "email_verification_resend", "success");
    await enumerationFloor(startedAt);
  }

  async forgotPassword(emailInput: string): Promise<void> {
    const startedAt = Date.now();
    const email = normalizeEmail(emailInput);
    const identity = await this.db.userIdentity.findUnique({
      where: { provider_providerSubject: { provider: "email", providerSubject: email } },
    });
    if (!identity) {
      await enumerationFloor(startedAt);
      return;
    }
    const raw = token();
    await this.db.authVerificationToken.create({
      data: {
        userId: identity.userId,
        tokenHash: hashToken(raw),
        purpose: "password_reset",
        expiresAt: new Date(Date.now() + AUTH_POLICY.passwordResetLifetimeMs),
      },
    });
    await this.emailService.send({ to: email, purpose: "password-reset", token: raw });
    await this.securityEvent(identity.userId, "password_recovery_requested", "success");
    await enumerationFloor(startedAt);
  }

  async resetPassword(raw: string, password: string): Promise<void> {
    try {
      validatePassword(password);
    } catch {
      throw new AuthError("invalid_password");
    }
    const record = await this.db.authVerificationToken.findFirst({
      where: {
        tokenHash: hashToken(raw),
        purpose: "password_reset",
        consumedAt: null,
        expiresAt: { gt: new Date() },
      },
    });
    if (!record?.userId) {
      await this.securityEvent(undefined, "password_reset", "failure");
      throw new AuthError("invalid_or_expired_token");
    }
    await this.db.$transaction(async (tx) => {
      await tx.userCredential.update({
        where: { userId: record.userId! },
        data: {
          passwordHash: await argon2.hash(password, { type: argon2.argon2id }),
          changedAt: new Date(),
        },
      });
      await tx.authVerificationToken.update({
        where: { id: record.id },
        data: { consumedAt: new Date() },
      });
      await tx.authSession.updateMany({
        where: { userId: record.userId! },
        data: { status: "revoked", revokedAt: new Date() },
      });
    });
    await this.securityEvent(record.userId, "password_reset", "success");
  }

  async changePassword(userId: string, currentPassword: string, password: string): Promise<void> {
    try {
      validatePassword(password);
    } catch {
      throw new AuthError("invalid_password");
    }
    const credential = await this.db.userCredential.findUnique({ where: { userId } });
    if (!credential || !(await argon2.verify(credential.passwordHash, currentPassword))) {
      await this.securityEvent(userId, "password_change", "failure");
      throw new AuthError("invalid_credentials", 401);
    }
    await this.db.$transaction(async (tx) => {
      await tx.userCredential.update({
        where: { userId },
        data: {
          passwordHash: await argon2.hash(password, { type: argon2.argon2id }),
          changedAt: new Date(),
        },
      });
      await tx.authSession.updateMany({
        where: { userId },
        data: { status: "revoked", revokedAt: new Date() },
      });
    });
    await this.securityEvent(userId, "password_change", "success");
  }

  async login(
    emailInput: string,
    password: string,
  ): Promise<{ accessToken: string; refreshToken: string; sessionId: string }> {
    this.logger?.debug({ event: "auth.login.started" }, "login started");
    const email = normalizeEmail(emailInput);
    const identity = await this.db.userIdentity.findUnique({
      where: { provider_providerSubject: { provider: "email", providerSubject: email } },
      include: { user: { include: { credentials: true } } },
    });
    if (
      !identity ||
      // identity.verifiedAt.getTime() === 0 ||
      !identity.user.credentials[0] ||
      !(await argon2.verify(identity.user.credentials[0].passwordHash, password))
    ) {
      await this.securityEvent(identity?.userId, "login", "failure");
      throw new AuthError("invalid_credentials", 401);
    }
    const now = Date.now();
    const sessionId = randomUUID();
    const refresh = token();
    await this.db.authSession.create({
      data: {
        id: sessionId,
        userId: identity.userId,
        tokenHash: hashToken(token()),
        expiresAt: new Date(now + AUTH_POLICY.sessionAbsoluteLifetimeMs),
      },
    });
    await this.db.authRefreshToken.create({
      data: {
        sessionId,
        tokenHash: hashToken(refresh),
        familyId: randomUUID(),
        expiresAt: new Date(now + AUTH_POLICY.sessionAbsoluteLifetimeMs),
      },
    });
    await this.securityEvent(identity.userId, "login", "success");
    return {
      accessToken: await this.accessToken(identity.userId, sessionId),
      refreshToken: refresh,
      sessionId,
    };
  }

  async refresh(
    raw: string,
  ): Promise<{ accessToken: string; refreshToken: string; sessionId: string }> {
    const replacement = token();
    const result = await this.db.$transaction(async (tx) => {
      await tx.$executeRaw(Prisma.sql`select pg_advisory_xact_lock(hashtext(${hashToken(raw)}))`);
      const current = await tx.authRefreshToken.findFirst({
        where: { tokenHash: hashToken(raw) },
        include: { session: true },
      });
      if (
        !current ||
        current.status !== "active" ||
        current.usedAt ||
        current.revokedAt ||
        current.expiresAt <= new Date() ||
        current.session.status !== "active" ||
        current.session.revokedAt ||
        current.session.expiresAt <= new Date()
      ) {
        if (current)
          await tx.authRefreshToken.updateMany({
            where: { familyId: current.familyId, status: "active" },
            data: { status: "revoked", revokedAt: new Date() },
          });
        return { kind: "blocked" as const, userId: current?.session.userId };
      }
      const claimed = await tx.authRefreshToken.updateMany({
        where: { id: current.id, status: "active", usedAt: null },
        data: { status: "used", usedAt: new Date() },
      });
      if (claimed.count !== 1) {
        await tx.authRefreshToken.updateMany({
          where: { familyId: current.familyId, status: "active" },
          data: { status: "revoked", revokedAt: new Date() },
        });
        return { kind: "blocked" as const, userId: current.session.userId };
      }
      await tx.authRefreshToken.create({
        data: {
          sessionId: current.sessionId,
          tokenHash: hashToken(replacement),
          familyId: current.familyId,
          expiresAt: current.session.expiresAt,
        },
      });
      return {
        kind: "success" as const,
        userId: current.session.userId,
        sessionId: current.sessionId,
      };
    });
    if (result.kind === "blocked") {
      await this.securityEvent(result.userId, "refresh", "blocked");
      throw new AuthError("refresh_reuse_or_expired", 401);
    }
    await this.securityEvent(result.userId, "refresh", "success");
    return {
      accessToken: await this.accessToken(result.userId, result.sessionId),
      refreshToken: replacement,
      sessionId: result.sessionId,
    };
  }

  async accessToken(userId: string, sessionId: string): Promise<string> {
    const { jwtSecret } = requireAuthConfig();
    return new SignJWT({ sid: sessionId })
      .setProtectedHeader({ alg: "HS256" })
      .setSubject(userId)
      .setIssuer("naila-api")
      .setAudience("naila")
      .setIssuedAt()
      .setExpirationTime(`${AUTH_POLICY.accessTokenLifetimeSeconds}s`)
      .sign(jwtSecret);
  }

  async verifyAccessToken(raw: string): Promise<{ userId: string; sessionId: string }> {
    const { jwtSecret } = requireAuthConfig();
    const { payload } = await jwtVerify(raw, jwtSecret, { issuer: "naila-api", audience: "naila" });
    const userId = payload.sub;
    const sessionId = typeof payload.sid === "string" ? payload.sid : undefined;
    if (!userId || !sessionId) throw new AuthError("invalid_access_token", 401);
    const now = new Date();
    const idleCutoff = new Date(now.getTime() - AUTH_POLICY.sessionIdleTimeoutMs);
    const session = await this.db.authSession.findUnique({ where: { id: sessionId } });
    if (
      !session ||
      session.userId !== userId ||
      session.status !== "active" ||
      session.revokedAt ||
      session.expiresAt <= now ||
      session.lastActivityAt <= idleCutoff
    )
      throw new AuthError("session_revoked", 401);
    const activityWriteCutoff = new Date(now.getTime() - 5 * 60 * 1000);
    if (session.lastActivityAt <= activityWriteCutoff) {
      const touched = await this.db.authSession.updateMany({
        where: {
          id: sessionId,
          userId,
          status: "active",
          revokedAt: null,
          expiresAt: { gt: now },
          lastActivityAt: { gt: idleCutoff, lt: now },
        },
        data: { lastActivityAt: now },
      });
      if (touched.count !== 1) throw new AuthError("session_revoked", 401);
    }
    return { userId, sessionId };
  }

  async verifyAccessTokenFromClaims(
    userId: string,
    sessionId: string,
  ): Promise<{ userId: string; sessionId: string }> {
    const now = new Date();
    const idleCutoff = new Date(now.getTime() - AUTH_POLICY.sessionIdleTimeoutMs);
    const session = await this.db.authSession.findUnique({ where: { id: sessionId } });
    if (
      !session ||
      session.userId !== userId ||
      session.status !== "active" ||
      session.revokedAt ||
      session.expiresAt <= now ||
      session.lastActivityAt <= idleCutoff
    )
      throw new AuthError("session_revoked", 401);
    return { userId, sessionId };
  }

  async revokeAll(userId: string): Promise<void> {
    await this.db.authSession.updateMany({
      where: { userId, status: "active" },
      data: { status: "revoked", revokedAt: new Date() },
    });
  }
  async revokeSession(userId: string, sessionId: string): Promise<void> {
    const result = await this.db.authSession.updateMany({
      where: { id: sessionId, userId },
      data: { status: "revoked", revokedAt: new Date() },
    });
    if (result.count !== 1) throw new AuthError("session_not_owned", 403);
    await this.securityEvent(userId, "session_revoke", "success");
  }
  async listSessions(userId: string) {
    return this.db.authSession.findMany({
      where: { userId },
      select: { id: true, status: true, createdAt: true, expiresAt: true, revokedAt: true },
      orderBy: { createdAt: "desc" },
    });
  }
  async currentUser(userId: string) {
    this.logger?.info(
      { event: "auth.current_user", userId: "[redacted]" },
      "current user requested",
    );
    return this.db.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        status: true,
        createdAt: true,
        identities: { select: { provider: true, providerSubject: true, verifiedAt: true } },
        memberships: { select: { id: true, organizationId: true, status: true } },
      },
    });
  }
}
