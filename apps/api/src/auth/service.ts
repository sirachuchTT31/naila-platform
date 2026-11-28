import * as argon2 from "argon2";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { Prisma, PrismaClient } from "@prisma/client";
import { HttpException } from "@nestjs/common";
import { SignJWT, jwtVerify } from "jose";
import { AUTH_POLICY, normalizeEmail, requireAuthConfig, validatePassword } from "./config";
import { AuthEmailSender } from "./email";

const hashToken = (value: string) => createHash("sha256").update(value).digest("hex");
const token = () => randomBytes(32).toString("base64url");
const enumerationFloor = async (startedAt: number): Promise<void> => { const remaining = 50 - (Date.now() - startedAt); if (remaining > 0) await new Promise<void>((resolve) => setTimeout(resolve, remaining)); };

export class AuthError extends HttpException { constructor(readonly code: string, status = 400) { super({ error: code }, status); } }

export class AuthService {
  constructor(private readonly db: PrismaClient, private readonly mail: AuthEmailSender) {}
  private async securityEvent(userId: string | undefined, eventType: string, outcome: "success" | "failure" | "blocked"): Promise<void> {
    await this.db.authSecurityEvent.create({ data: { ...(userId ? { userId } : {}), eventType, outcome } });
  }
  async recordSecurityEvent(userId: string | undefined, eventType: string, outcome: "success" | "failure" | "blocked"): Promise<void> { await this.securityEvent(userId, eventType, outcome); }

  async register(emailInput: string, password: string): Promise<void> {
    const email = normalizeEmail(emailInput); validatePassword(password);
    const existing = await this.db.userIdentity.findUnique({ where: { provider_providerSubject: { provider: "email", providerSubject: email } } });
    if (existing) return;
    const userId = randomUUID(); const raw = token();
    await this.db.$transaction(async (tx) => {
      const user = await tx.user.create({ data: { id: userId, status: "active" } });
      await tx.userIdentity.create({ data: { userId: user.id, provider: "email", providerSubject: email, verifiedAt: new Date(0) } });
      await tx.userCredential.create({ data: { userId: user.id, passwordHash: await argon2.hash(password, { type: argon2.argon2id }) } });
      await tx.authVerificationToken.create({ data: { userId: user.id, tokenHash: hashToken(raw), purpose: "email_verification", expiresAt: new Date(Date.now() + AUTH_POLICY.emailVerificationLifetimeMs) } });
      await tx.authSecurityEvent.create({ data: { userId: user.id, eventType: "registration", outcome: "success" } });
    });
    await this.mail.send({ to: email, purpose: "verification", token: raw });
  }

  async verifyEmail(raw: string): Promise<void> {
    const record = await this.db.authVerificationToken.findFirst({ where: { tokenHash: hashToken(raw), purpose: "email_verification", consumedAt: null, expiresAt: { gt: new Date() } } });
    if (!record?.userId) { await this.securityEvent(undefined, "email_verification", "failure"); throw new AuthError("invalid_or_expired_token"); }
    await this.db.$transaction(async (tx) => {
      await tx.authVerificationToken.update({ where: { id: record.id }, data: { consumedAt: new Date() } });
      await tx.userIdentity.updateMany({ where: { userId: record.userId!, provider: "email" }, data: { verifiedAt: new Date() } });
    });
    await this.securityEvent(record.userId, "email_verification", "success");
  }

  async resendVerification(emailInput: string): Promise<void> {
    const startedAt = Date.now();
    const email = normalizeEmail(emailInput);
    const identity = await this.db.userIdentity.findUnique({ where: { provider_providerSubject: { provider: "email", providerSubject: email } } });
    if (!identity || identity.verifiedAt.getTime() !== 0) { await enumerationFloor(startedAt); return; }
    const raw = token();
    await this.db.authVerificationToken.create({ data: { userId: identity.userId, tokenHash: hashToken(raw), purpose: "email_verification", expiresAt: new Date(Date.now() + AUTH_POLICY.emailVerificationLifetimeMs) } });
    await this.mail.send({ to: email, purpose: "verification", token: raw });
    await this.securityEvent(identity.userId, "email_verification_resend", "success");
    await enumerationFloor(startedAt);
  }

  async forgotPassword(emailInput: string): Promise<void> {
    const startedAt = Date.now();
    const email = normalizeEmail(emailInput);
    const identity = await this.db.userIdentity.findUnique({ where: { provider_providerSubject: { provider: "email", providerSubject: email } } });
    if (!identity) { await enumerationFloor(startedAt); return; }
    const raw = token();
    await this.db.authVerificationToken.create({ data: { userId: identity.userId, tokenHash: hashToken(raw), purpose: "password_reset", expiresAt: new Date(Date.now() + AUTH_POLICY.passwordResetLifetimeMs) } });
    await this.mail.send({ to: email, purpose: "password-reset", token: raw });
    await this.securityEvent(identity.userId, "password_recovery_requested", "success");
    await enumerationFloor(startedAt);
  }

  async resetPassword(raw: string, password: string): Promise<void> {
    validatePassword(password);
    const record = await this.db.authVerificationToken.findFirst({ where: { tokenHash: hashToken(raw), purpose: "password_reset", consumedAt: null, expiresAt: { gt: new Date() } } });
    if (!record?.userId) { await this.securityEvent(undefined, "password_reset", "failure"); throw new AuthError("invalid_or_expired_token"); }
    await this.db.$transaction(async (tx) => {
      await tx.userCredential.update({ where: { userId: record.userId! }, data: { passwordHash: await argon2.hash(password, { type: argon2.argon2id }), changedAt: new Date() } });
      await tx.authVerificationToken.update({ where: { id: record.id }, data: { consumedAt: new Date() } });
      await tx.authSession.updateMany({ where: { userId: record.userId! }, data: { status: "revoked", revokedAt: new Date() } });
    });
    await this.securityEvent(record.userId, "password_reset", "success");
  }

  async changePassword(userId: string, currentPassword: string, password: string): Promise<void> {
    validatePassword(password);
    const credential = await this.db.userCredential.findUnique({ where: { userId } });
    if (!credential || !(await argon2.verify(credential.passwordHash, currentPassword))) { await this.securityEvent(userId, "password_change", "failure"); throw new AuthError("invalid_credentials", 401); }
    await this.db.$transaction(async (tx) => {
      await tx.userCredential.update({ where: { userId }, data: { passwordHash: await argon2.hash(password, { type: argon2.argon2id }), changedAt: new Date() } });
      await tx.authSession.updateMany({ where: { userId }, data: { status: "revoked", revokedAt: new Date() } });
    });
    await this.securityEvent(userId, "password_change", "success");
  }

  async login(emailInput: string, password: string): Promise<{ accessToken: string; refreshToken: string; sessionId: string }> {
    const email = normalizeEmail(emailInput);
    const identity = await this.db.userIdentity.findUnique({ where: { provider_providerSubject: { provider: "email", providerSubject: email } }, include: { user: { include: { credentials: true } } } });
    if (!identity || identity.verifiedAt.getTime() === 0 || !identity.user.credentials[0] || !(await argon2.verify(identity.user.credentials[0].passwordHash, password))) { await this.securityEvent(identity?.userId, "login", "failure"); throw new AuthError("invalid_credentials", 401); }
    const now = Date.now(); const sessionId = randomUUID(); const refresh = token();
    await this.db.authSession.create({ data: { id: sessionId, userId: identity.userId, tokenHash: hashToken(token()), expiresAt: new Date(now + AUTH_POLICY.sessionAbsoluteLifetimeMs) } });
    await this.db.authRefreshToken.create({ data: { sessionId, tokenHash: hashToken(refresh), familyId: randomUUID(), expiresAt: new Date(now + AUTH_POLICY.sessionAbsoluteLifetimeMs) } });
    await this.securityEvent(identity.userId, "login", "success");
    return { accessToken: await this.accessToken(identity.userId, sessionId), refreshToken: refresh, sessionId };
  }

  async refresh(raw: string): Promise<{ accessToken: string; refreshToken: string; sessionId: string }> {
    const replacement = token();
    const result = await this.db.$transaction(async (tx) => {
      await tx.$executeRaw(Prisma.sql`select pg_advisory_xact_lock(hashtext(${hashToken(raw)}))`);
      const current = await tx.authRefreshToken.findFirst({ where: { tokenHash: hashToken(raw) }, include: { session: true } });
      if (!current || current.status !== "active" || current.usedAt || current.revokedAt || current.expiresAt <= new Date() || current.session.status !== "active" || current.session.revokedAt || current.session.expiresAt <= new Date()) {
        if (current) await tx.authRefreshToken.updateMany({ where: { familyId: current.familyId, status: "active" }, data: { status: "revoked", revokedAt: new Date() } });
        return { kind: "blocked" as const, userId: current?.session.userId };
      }
      const claimed = await tx.authRefreshToken.updateMany({ where: { id: current.id, status: "active", usedAt: null }, data: { status: "used", usedAt: new Date() } });
      if (claimed.count !== 1) { await tx.authRefreshToken.updateMany({ where: { familyId: current.familyId, status: "active" }, data: { status: "revoked", revokedAt: new Date() } }); return { kind: "blocked" as const, userId: current.session.userId }; }
      await tx.authRefreshToken.create({ data: { sessionId: current.sessionId, tokenHash: hashToken(replacement), familyId: current.familyId, expiresAt: current.session.expiresAt } });
      return { kind: "success" as const, userId: current.session.userId, sessionId: current.sessionId };
    });
    if (result.kind === "blocked") { await this.securityEvent(result.userId, "refresh", "blocked"); throw new AuthError("refresh_reuse_or_expired", 401); }
    await this.securityEvent(result.userId, "refresh", "success");
    return { accessToken: await this.accessToken(result.userId, result.sessionId), refreshToken: replacement, sessionId: result.sessionId };
  }

  async accessToken(userId: string, sessionId: string): Promise<string> {
    const { jwtSecret } = requireAuthConfig();
    return new SignJWT({ sid: sessionId }).setProtectedHeader({ alg: "HS256" }).setSubject(userId).setIssuer("naila-api").setAudience("naila").setIssuedAt().setExpirationTime(`${AUTH_POLICY.accessTokenLifetimeSeconds}s`).sign(jwtSecret);
  }

  async verifyAccessToken(raw: string): Promise<{ userId: string; sessionId: string }> {
    const { jwtSecret } = requireAuthConfig(); const { payload } = await jwtVerify(raw, jwtSecret, { issuer: "naila-api", audience: "naila" });
    const userId = payload.sub; const sessionId = typeof payload.sid === "string" ? payload.sid : undefined;
    if (!userId || !sessionId) throw new AuthError("invalid_access_token", 401);
    const now = new Date(); const idleCutoff = new Date(now.getTime() - AUTH_POLICY.sessionIdleTimeoutMs);
    const session = await this.db.authSession.findUnique({ where: { id: sessionId } });
    if (!session || session.userId !== userId || session.status !== "active" || session.revokedAt || session.expiresAt <= now || session.lastActivityAt <= idleCutoff) throw new AuthError("session_revoked", 401);
    const activityWriteCutoff = new Date(now.getTime() - 5 * 60 * 1000);
    if (session.lastActivityAt <= activityWriteCutoff) {
      const touched = await this.db.authSession.updateMany({ where: { id: sessionId, userId, status: "active", revokedAt: null, expiresAt: { gt: now }, lastActivityAt: { gt: idleCutoff, lt: now } }, data: { lastActivityAt: now } });
      if (touched.count !== 1) throw new AuthError("session_revoked", 401);
    }
    return { userId, sessionId };
  }

  async revokeAll(userId: string): Promise<void> { await this.db.authSession.updateMany({ where: { userId, status: "active" }, data: { status: "revoked", revokedAt: new Date() } }); }
  async revokeSession(userId: string, sessionId: string): Promise<void> {
    const result = await this.db.authSession.updateMany({ where: { id: sessionId, userId }, data: { status: "revoked", revokedAt: new Date() } });
    if (result.count !== 1) throw new AuthError("session_not_owned", 403);
    await this.securityEvent(userId, "session_revoke", "success");
  }
  async listSessions(userId: string) { return this.db.authSession.findMany({ where: { userId }, select: { id: true, status: true, createdAt: true, expiresAt: true, revokedAt: true }, orderBy: { createdAt: "desc" } }); }
  async currentUser(userId: string) { return this.db.user.findUnique({ where: { id: userId }, select: { id: true, status: true, createdAt: true, identities: { select: { provider: true, providerSubject: true, verifiedAt: true } }, memberships: { select: { id: true, organizationId: true, status: true } } } }); }
}
