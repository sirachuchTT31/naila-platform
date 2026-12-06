import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { Prisma, PrismaClient } from "@prisma/client";
import { PinoLogger } from "nestjs-pino";

type Input = { code?: string; name?: string; description?: string; status?: string };

@Injectable()
export class DepartmentService {
  constructor(
    private readonly db: PrismaClient,
    private readonly logger: PinoLogger,
  ) {
    this.logger.setContext("DepartmentService");
  }

  private normalize(input: Input) {
    return {
      ...input,
      ...(input.code === undefined ? {} : { code: input.code.trim().toUpperCase() }),
      ...(input.name === undefined ? {} : { name: input.name.trim() }),
      ...(input.description === undefined ? {} : { description: input.description.trim() || null }),
    };
  }

  private async membership(tx: Prisma.TransactionClient, userId: string, organizationId: string) {
    const membership = await tx.organizationMembership.findFirst({
      where: { userId, organizationId, status: "active", organization: { status: "active" } },
      include: { roles: { include: { role: true } } },
    });
    if (!membership) throw new NotFoundException("organization_not_found");
    if (!membership.roles.some(({ role }) => role.key === "owner" || role.key === "hr_admin"))
      throw new ForbiddenException("organization_manage_required");
    return membership;
  }

  private async withTenant<T>(
    organizationId: string,
    callback: (tx: Prisma.TransactionClient) => Promise<T>,
  ) {
    return this.db.$transaction(async (tx) => {
      await tx.$executeRaw(
        Prisma.sql`select set_config('app.current_organization_id', ${organizationId}, true)`,
      );
      return callback(tx);
    });
  }

  async list(
    userId: string,
    organizationId: string,
    query: { search?: string; status?: string; page?: string; pageSize?: string },
  ) {
    return this.withTenant(organizationId, async (tx) => {
      await this.membership(tx, userId, organizationId);
      const page = Math.max(1, Number(query.page) || 1);
      const pageSize = Math.min(100, Math.max(1, Number(query.pageSize) || 20));
      const where: Prisma.DepartmentWhereInput = {
        organizationId,
        ...(query.status ? { status: query.status } : {}),
        ...(query.search
          ? {
              OR: [
                { code: { contains: query.search.trim().toUpperCase(), mode: "insensitive" } },
                { name: { contains: query.search.trim(), mode: "insensitive" } },
              ],
            }
          : {}),
      };
      const [items, total] = await Promise.all([
        tx.department.findMany({
          where,
          orderBy: [{ name: "asc" }, { id: "asc" }],
          skip: (page - 1) * pageSize,
          take: pageSize,
        }),
        tx.department.count({ where }),
      ]);
      return { items, page, pageSize, total, totalPages: Math.ceil(total / pageSize) };
    });
  }

  async create(userId: string, organizationId: string, input: Input) {
    const data = this.normalize(input) as {
      code: string;
      name: string;
      description?: string | null;
    };
    return this.withTenant(organizationId, async (tx) => {
      const membership = await this.membership(tx, userId, organizationId);
      try {
        const department = await tx.department.create({
          data: {
            organizationId,
            code: data.code,
            name: data.name,
            description: data.description ?? null,
          },
        });
        await tx.auditLog.create({
          data: {
            organizationId,
            membershipId: membership.id,
            action: "department.created",
            subjectType: "department",
            subjectId: department.id,
            metadata: { code: department.code },
          },
        });
        this.logger.info(
          { event: "department.created", organizationId, departmentId: department.id },
          "department created",
        );
        return department;
      } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002")
          throw new ConflictException("department_duplicate");
        throw error;
      }
    });
  }

  async detail(userId: string, organizationId: string, departmentId: string) {
    return this.withTenant(organizationId, async (tx) => {
      await this.membership(tx, userId, organizationId);
      const department = await tx.department.findFirst({
        where: { id: departmentId, organizationId },
      });
      if (!department) throw new NotFoundException("department_not_found");
      return department;
    });
  }

  async update(userId: string, organizationId: string, departmentId: string, input: Input) {
    const data = this.normalize(input);
    return this.withTenant(organizationId, async (tx) => {
      const membership = await this.membership(tx, userId, organizationId);
      try {
        const existing = await tx.department.findFirst({
          where: { id: departmentId, organizationId },
        });
        if (!existing) throw new NotFoundException("department_not_found");
        const department = await tx.department.update({ where: { id: existing.id }, data });
        await tx.auditLog.create({
          data: {
            organizationId,
            membershipId: membership.id,
            action: "department.updated",
            subjectType: "department",
            subjectId: department.id,
            metadata: { status: department.status },
          },
        });
        return department;
      } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002")
          throw new ConflictException("department_duplicate");
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025")
          throw new NotFoundException("department_not_found");
        throw error;
      }
    });
  }
}
