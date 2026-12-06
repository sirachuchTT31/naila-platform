import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { Prisma, PrismaClient } from "@prisma/client";
import { PinoLogger } from "nestjs-pino";
import { randomUUID } from "node:crypto";

const defaultTimezone = "Asia/Bangkok";

function isValidTimezone(value: string): boolean {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: value }).format();
    return true;
  } catch {
    return false;
  }
}

@Injectable()
export class OrganizationService {
  constructor(
    private readonly db: PrismaClient,
    private readonly logger: PinoLogger,
  ) {
    this.logger.setContext("OrganizationService");
  }

  async create(userId: string, input: { name: string; timezone?: string }) {
    const identity = await this.db.userIdentity.findFirst({ where: { userId, provider: "email" } });
    if (!identity || identity.verifiedAt.getTime() === 0)
      throw new ForbiddenException("email_verification_required");
    const name = input.name.trim();
    const baseSlug =
      name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "") || "organization";
    const slug = `${baseSlug.slice(0, 48)}-${randomUUID().slice(0, 8)}`;
    const timezone = input.timezone?.trim() || defaultTimezone;
    if (!isValidTimezone(timezone)) throw new ConflictException("invalid_timezone");
    this.logger.info(
      { event: "organization.creation.started", userId: "[redacted]" },
      "organization creation started",
    );
    try {
      const organization = await this.db.$transaction(async (tx) => {
        const created = await tx.organization.create({ data: { name, slug, status: "active" } });
        await tx.$executeRaw(
          Prisma.sql`update organizations set timezone = ${timezone} where id = ${created.id}::uuid`,
        );
        const membership = await tx.organizationMembership.create({
          data: { organizationId: created.id, userId, status: "active" },
        });
        const owner = await tx.role.findUnique({ where: { key: "owner" } });
        if (!owner) throw new Error("owner role is not seeded");
        await tx.membershipRole.create({ data: { membershipId: membership.id, roleId: owner.id } });
        return {
          id: created.id,
          name: created.name,
          slug: created.slug,
          timezone,
          status: created.status,
          roleKeys: ["owner"],
        };
      });
      this.logger.info(
        {
          event: "organization.creation.completed",
          organizationId: organization.id,
          userId: "[redacted]",
        },
        "organization creation completed",
      );
      return organization;
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002")
        throw new ConflictException("organization_slug_taken");
      this.logger.warn(
        {
          event: "organization.creation.rejected",
          errorMessage: error instanceof Error ? error.message : "unknown",
        },
        "organization creation rejected",
      );
      throw error;
    }
  }

  async list(userId: string) {
    const memberships = await this.db.organizationMembership.findMany({
      where: { userId, status: "active", organization: { status: "active" }, roles: { some: {} } },
      select: {
        roles: { select: { role: { select: { key: true } } } },
        organization: {
          select: { id: true, name: true, slug: true, status: true, timezone: true },
        },
      },
    });
    return memberships.map(({ organization, roles }) => ({
      ...organization,
      roleKeys: roles.map(({ role }) => role.key),
    }));
  }

  async detail(userId: string, organizationId: string) {
    const membership = await this.db.organizationMembership.findFirst({
      where: {
        userId,
        organizationId,
        status: "active",
        organization: { status: "active" },
        roles: { some: {} },
      },
      select: {
        roles: { select: { role: { select: { key: true } } } },
        organization: {
          select: { id: true, name: true, slug: true, status: true, timezone: true },
        },
      },
    });
    if (!membership) throw new NotFoundException("organization_not_found");
    return { ...membership.organization, roleKeys: membership.roles.map(({ role }) => role.key) };
  }
}
