import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from "@nestjs/common";
import { Prisma, PrismaClient } from "@prisma/client";
import { randomBytes, createHash } from "node:crypto";
import { ConfigService } from "@nestjs/config";
import { PinoLogger } from "nestjs-pino";
import { Inject } from "@nestjs/common";
import { EMAIL_SENDER } from "../email/email.module";
import type { AuthEmailSender } from "../email/email.types";
import { applicationUrl } from "../../config/application-url";

@Injectable()
export class InvitationService {
  constructor(
    private readonly db: PrismaClient,
    private readonly config: ConfigService,
    private readonly logger: PinoLogger,
    @Inject(EMAIL_SENDER) private readonly mail: AuthEmailSender,
  ) {
    this.logger.setContext("InvitationService");
  }
  private hash(token: string) {
    return createHash("sha256").update(token).digest("hex");
  }
  private async tenant<T>(
    organizationId: string,
    fn: (tx: Prisma.TransactionClient) => Promise<T>,
  ) {
    return this.db.$transaction(async (tx) => {
      await tx.$executeRaw(
        Prisma.sql`select set_config('app.current_organization_id', ${organizationId}, true)`,
      );
      return fn(tx);
    });
  }
  private async manager(tx: Prisma.TransactionClient, userId: string, organizationId: string) {
    const membership = await tx.organizationMembership.findFirst({
      where: { userId, organizationId, status: "active", organization: { status: "active" } },
      include: { roles: { include: { role: true } } },
    });
    if (!membership) throw new NotFoundException("organization_not_found");
    if (!membership.roles.some(({ role }) => role.key === "owner" || role.key === "hr_admin"))
      throw new ForbiddenException("employee_manage_required");
    return membership;
  }
  private url(raw: string) {
    return applicationUrl(
      this.config.get<string>("APP_URL"),
      "/invitations/accept",
      { token: raw },
      this.config.get<string>("NODE_ENV") === "production",
    );
  }
  private async issue(
    tx: Prisma.TransactionClient,
    organizationId: string,
    employeeId: string,
    creatorId: string,
  ) {
    await tx.$queryRaw(
      Prisma.sql`select id from employees where id = ${employeeId}::uuid and organization_id = ${organizationId}::uuid for update`,
    );
    const employee = await tx.employee.findFirst({
      where: { id: employeeId, organizationId, deletedAt: null },
    });
    if (!employee) throw new NotFoundException("employee_not_found");
    if (employee.status !== "active") throw new ConflictException("employee_inactive");
    if (!employee.email) throw new ConflictException("employee_email_required");
    if (employee.membershipId) throw new ConflictException("employee_already_linked");
    const now = new Date();
    const previous = await tx.employeeInvitation.findMany({
      where: { organizationId, employeeId, status: "pending" },
      select: { id: true, tokenHash: true, expiresAt: true },
    });
    for (const old of previous) {
      const expired = old.expiresAt <= now;
      await tx.employeeInvitation.update({
        where: { id: old.id },
        data: expired ? { status: "expired" } : { status: "revoked", revokedAt: now },
      });
      await tx.invitationRegistry.deleteMany({
        where: { invitationId: old.id, organizationId, tokenHash: old.tokenHash },
      });
    }
    const raw = randomBytes(32).toString("base64url");
    const tokenHash = this.hash(raw);
    const invitation = await tx.employeeInvitation.create({
      data: {
        organizationId,
        employeeId,
        tokenHash,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        status: "pending",
        createdByMembershipId: creatorId,
      },
    });
    await tx.invitationRegistry.create({
      data: { tokenHash, organizationId, invitationId: invitation.id },
    });
    await tx.auditLog.create({
      data: {
        organizationId,
        membershipId: creatorId,
        action: "employee.invitation.created",
        subjectType: "employee_invitation",
        subjectId: invitation.id,
        metadata: { employeeId },
      },
    });
    const organization = await tx.organization.findUniqueOrThrow({ where: { id: organizationId } });
    return {
      ...invitation,
      invitationUrl: this.url(raw),
      rawToken: raw,
      recipientEmail: employee.email,
      organizationName: organization.name,
    };
  }
  async create(userId: string, organizationId: string, employeeId: string) {
    const result = await this.tenant(organizationId, async (tx) =>
      this.issue(
        tx,
        organizationId,
        employeeId,
        (await this.manager(tx, userId, organizationId)).id,
      ),
    );
    await this.mail.send({
      to: result.recipientEmail!,
      purpose: "invitation",
      token: result.rawToken,
      url: result.invitationUrl,
      organizationName: result.organizationName,
    });
    const safe = { ...result } as Record<string, unknown>;
    delete safe.rawToken;
    delete safe.recipientEmail;
    delete safe.organizationName;
    return safe;
  }
  async regenerate(userId: string, organizationId: string, employeeId: string) {
    return this.create(userId, organizationId, employeeId);
  }
  async revoke(userId: string, organizationId: string, invitationId: string) {
    return this.tenant(organizationId, async (tx) => {
      const m = await this.manager(tx, userId, organizationId);
      const invitation = await tx.employeeInvitation.findFirst({
        where: { id: invitationId, organizationId, status: "pending" },
      });
      if (!invitation) throw new NotFoundException("invitation_not_found");
      const updated = await tx.employeeInvitation.update({
        where: { id: invitation.id },
        data: { status: "revoked", revokedAt: new Date() },
      });
      await tx.invitationRegistry.deleteMany({
        where: { invitationId: invitation.id, organizationId, tokenHash: invitation.tokenHash },
      });
      await tx.auditLog.create({
        data: {
          organizationId,
          membershipId: m.id,
          action: "employee.invitation.revoked",
          subjectType: "employee_invitation",
          subjectId: invitation.id,
        },
      });
      return updated;
    });
  }
  async status(userId: string, organizationId: string, employeeId: string) {
    return this.tenant(organizationId, async (tx) => {
      await this.manager(tx, userId, organizationId);
      const invitation = await tx.employeeInvitation.findFirst({
        where: { organizationId, employeeId },
        orderBy: { createdAt: "desc" },
      });
      if (!invitation) throw new NotFoundException("invitation_not_found");
      if (invitation.status === "pending" && invitation.expiresAt <= new Date()) {
        const expired = await tx.employeeInvitation.update({
          where: { id: invitation.id },
          data: { status: "expired" },
        });
        await tx.invitationRegistry.deleteMany({
          where: { invitationId: invitation.id, organizationId, tokenHash: invitation.tokenHash },
        });
        return expired;
      }
      return invitation;
    });
  }
  private async route(raw: string) {
    const tokenHash = this.hash(raw);
    const route = await this.db.invitationRegistry.findUnique({ where: { tokenHash } });
    if (!route) throw new NotFoundException("invitation_unavailable");
    return { ...route, tokenHash };
  }
  async validate(raw: string) {
    const route = await this.route(raw);
    return this.tenant(route.organizationId, async (tx) => {
      const invitation = await tx.employeeInvitation.findFirst({
        where: {
          id: route.invitationId,
          organizationId: route.organizationId,
          tokenHash: route.tokenHash,
        },
        include: { employee: true, organization: true },
      });
      if (!invitation || invitation.status !== "pending")
        throw new NotFoundException("invitation_unavailable");
      if (invitation.expiresAt <= new Date()) {
        await tx.employeeInvitation.update({
          where: { id: invitation.id },
          data: { status: "expired" },
        });
        await tx.invitationRegistry.deleteMany({
          where: {
            invitationId: invitation.id,
            organizationId: route.organizationId,
            tokenHash: route.tokenHash,
          },
        });
        throw new ConflictException("invitation_unavailable");
      }
      if (
        !invitation.employee ||
        invitation.employee.deletedAt ||
        invitation.employee.status !== "active"
      )
        throw new ConflictException("invitation_unavailable");

      return {
        id: invitation.id,
        organizationId: invitation.organizationId,
        organizationName: invitation.organization.name,
        employeeId: invitation.employeeId,
        employeeEmail: invitation.employee.email,
        expiresAt: invitation.expiresAt,
        status: invitation.status,
      };
    });
  }
  async accept(userId: string, raw: string) {
    const route = await this.route(raw);
    return this.tenant(route.organizationId, async (tx) => {
      const candidate = await tx.employeeInvitation.findFirst({
        where: { id: route.invitationId, organizationId: route.organizationId },
        select: { employeeId: true },
      });
      if (!candidate?.employeeId) throw new ConflictException("invitation_unavailable");
      await tx.$queryRaw(
        Prisma.sql`select id from employees where id = ${candidate.employeeId}::uuid and organization_id = ${route.organizationId}::uuid for update`,
      );
      const currentRoute = await tx.invitationRegistry.findUnique({
        where: { tokenHash: route.tokenHash },
      });
      if (
        !currentRoute ||
        currentRoute.invitationId !== route.invitationId ||
        currentRoute.organizationId !== route.organizationId
      )
        throw new ConflictException("invitation_unavailable");
      const invitation = await tx.employeeInvitation.findFirst({
        where: {
          id: currentRoute.invitationId,
          organizationId: currentRoute.organizationId,
          tokenHash: currentRoute.tokenHash,
        },
        include: { employee: true },
      });
      if (!invitation || invitation.status !== "pending" || invitation.expiresAt <= new Date())
        throw new ConflictException("invitation_unavailable");
      if (
        !invitation.employee ||
        invitation.employee.deletedAt ||
        invitation.employee.status !== "active"
      )
        throw new ConflictException("invitation_unavailable");
      const identity = await tx.userIdentity.findFirst({ where: { userId, provider: "email" } });
      if (!identity?.verifiedAt || identity.verifiedAt.getTime() === 0)
        throw new UnauthorizedException("email_verification_required");
      if (
        !invitation.employee.email ||
        identity.providerSubject.toLowerCase() !== invitation.employee.email.toLowerCase()
      )
        throw new ForbiddenException("invitation_email_mismatch");
      const membership = await tx.organizationMembership.upsert({
        where: { organizationId_userId: { organizationId: currentRoute.organizationId, userId } },
        create: { organizationId: currentRoute.organizationId, userId, status: "active" },
        update: {},
      });
      if (membership.status !== "active") throw new ForbiddenException("membership_not_active");
      const employeeRole = await tx.role.findUnique({ where: { key: "employee" } });
      if (!employeeRole) throw new Error("employee role is not seeded");
      await tx.membershipRole.upsert({
        where: { membershipId_roleId: { membershipId: membership.id, roleId: employeeRole.id } },
        create: { membershipId: membership.id, roleId: employeeRole.id },
        update: {},
      });
      const linked = await tx.employee.updateMany({
        where: {
          id: invitation.employeeId!,
          organizationId: currentRoute.organizationId,
          membershipId: null,
          deletedAt: null,
        },
        data: { membershipId: membership.id },
      });
      if (linked.count !== 1) throw new ConflictException("employee_already_linked");
      await tx.employeeInvitation.update({
        where: { id: invitation.id },
        data: { status: "accepted", acceptedAt: new Date() },
      });
      await tx.invitationRegistry.deleteMany({
        where: {
          invitationId: invitation.id,
          organizationId: currentRoute.organizationId,
          tokenHash: currentRoute.tokenHash,
        },
      });
      await tx.auditLog.create({
        data: {
          organizationId: currentRoute.organizationId,
          membershipId: membership.id,
          action: "employee.invitation.accepted",
          subjectType: "employee_invitation",
          subjectId: invitation.id,
        },
      });
      return {
        organizationId: currentRoute.organizationId,
        employeeId: invitation.employeeId,
        membershipId: membership.id,
      };
    });
  }
}
