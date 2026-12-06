import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { Prisma, PrismaClient } from "@prisma/client";
import { PinoLogger } from "nestjs-pino";

@Injectable()
export class EmployeeService {
  constructor(
    private readonly db: PrismaClient,
    private readonly logger: PinoLogger,
  ) {
    this.logger.setContext("EmployeeService");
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
  private async member(tx: Prisma.TransactionClient, userId: string, organizationId: string) {
    const membership = await tx.organizationMembership.findFirst({
      where: { userId, organizationId, status: "active", organization: { status: "active" } },
      include: { roles: { include: { role: true } } },
    });
    if (!membership) throw new NotFoundException("organization_not_found");
    if (!membership.roles.some(({ role }) => role.key === "owner" || role.key === "hr_admin"))
      throw new ForbiddenException("employee_manage_required");
    return membership;
  }
  private normalize(input: Record<string, unknown>) {
    const result = { ...input } as Record<string, unknown>;
    if (typeof result.employeeCode === "string")
      result.employeeCode = result.employeeCode.trim().toUpperCase();
    for (const key of ["firstName", "lastName", "displayName", "email", "jobTitle"])
      if (typeof result[key] === "string") result[key] = (result[key] as string).trim() || null;
    for (const key of ["employmentStartDate", "employmentEndDate"])
      if (typeof result[key] === "string") result[key] = new Date(result[key] as string);
    return result;
  }
  private display(data: {
    displayName: string | null;
    firstName: string | null;
    lastName: string | null;
    employeeCode: string;
  }) {
    return (
      data.displayName ||
      [data.firstName, data.lastName].filter(Boolean).join(" ") ||
      data.employeeCode
    );
  }
  private async validateRefs(
    tx: Prisma.TransactionClient,
    organizationId: string,
    data: Record<string, unknown>,
  ) {
    if (data.departmentId) {
      const d = await tx.department.findFirst({
        where: { id: data.departmentId as string, organizationId },
      });
      if (!d) throw new NotFoundException("department_not_found");
      if (d.status !== "active") throw new ConflictException("department_inactive");
    }
    if (data.membershipId) {
      const m = await tx.organizationMembership.findFirst({
        where: { id: data.membershipId as string, organizationId },
      });
      if (!m) throw new NotFoundException("membership_not_found");
    }
  }
  async list(
    userId: string,
    organizationId: string,
    query: {
      search?: string;
      departmentId?: string;
      status?: string;
      page?: string;
      pageSize?: string;
    },
  ) {
    return this.tenant(organizationId, async (tx) => {
      await this.member(tx, userId, organizationId);
      const page = Math.max(1, Number(query.page) || 1);
      const pageSize = Math.min(100, Math.max(1, Number(query.pageSize) || 20));
      const search = query.search?.trim();
      const where: Prisma.EmployeeWhereInput = {
        organizationId,
        deletedAt: null,
        ...(query.departmentId ? { departmentId: query.departmentId } : {}),
        ...(query.status ? { status: query.status } : {}),
        ...(search
          ? {
              OR: [
                { employeeCode: { contains: search.toUpperCase(), mode: "insensitive" } },
                { firstName: { contains: search, mode: "insensitive" } },
                { lastName: { contains: search, mode: "insensitive" } },
                { email: { contains: search, mode: "insensitive" } },
              ],
            }
          : {}),
      };
      const [items, total] = await Promise.all([
        tx.employee.findMany({
          where,
          orderBy: [{ employeeCode: "asc" }, { id: "asc" }],
          skip: (page - 1) * pageSize,
          take: pageSize,
        }),
        tx.employee.count({ where }),
      ]);
      const invitations = await tx.employeeInvitation.findMany({
        where: { organizationId, employeeId: { in: items.map((item) => item.id) } },
        orderBy: { createdAt: "desc" },
      });
      const latest = new Map<string, (typeof invitations)[number]>();
      for (const invitation of invitations)
        if (invitation.employeeId !== null && !latest.has(invitation.employeeId))
          latest.set(invitation.employeeId, invitation);
      return {
        items: items.map((item) => {
          const invitation = latest.get(item.id);
          return {
            ...item,
            displayName: this.display(item),
            invitationStatus: item.membershipId ? "accepted" : (invitation?.status ?? null),
            invitationId: invitation?.id ?? null,
            invitationExpiresAt: invitation?.expiresAt ?? null,
          };
        }),
        page,
        pageSize,
        total,
        totalPages: Math.ceil(total / pageSize),
      };
    });
  }
  async create(userId: string, organizationId: string, input: Record<string, unknown>) {
    const data = this.normalize(input);
    const displayName =
      (data.displayName as string | null | undefined) ||
      `${data.firstName} ${data.lastName}`.trim() ||
      (data.employeeCode as string);
    return this.tenant(organizationId, async (tx) => {
      const membership = await this.member(tx, userId, organizationId);
      await this.validateRefs(tx, organizationId, data);
      try {
        const employee = await tx.employee.create({
          data: {
            organizationId,
            employeeCode: data.employeeCode as string,
            firstName: data.firstName as string,
            lastName: data.lastName as string,
            displayName,
            email: (data.email as string | undefined) ?? null,
            departmentId: (data.departmentId as string | undefined) ?? null,
            jobTitle: (data.jobTitle as string | undefined) ?? null,
            employmentStartDate: (data.employmentStartDate as Date | undefined) ?? null,
            employmentEndDate: (data.employmentEndDate as Date | undefined) ?? null,
            membershipId: (data.membershipId as string | undefined) ?? null,
          },
        });
        await tx.auditLog.create({
          data: {
            organizationId,
            membershipId: membership.id,
            action: "employee.created",
            subjectType: "employee",
            subjectId: employee.id,
            metadata: { employeeCode: employee.employeeCode },
          },
        });
        return { ...employee, displayName: this.display(employee) };
      } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002")
          throw new ConflictException("employee_duplicate");
        throw error;
      }
    });
  }
  async detail(userId: string, organizationId: string, employeeId: string) {
    return this.tenant(organizationId, async (tx) => {
      await this.member(tx, userId, organizationId);
      const employee = await tx.employee.findFirst({
        where: { id: employeeId, organizationId, deletedAt: null },
      });
      if (!employee) throw new NotFoundException("employee_not_found");
      return { ...employee, displayName: this.display(employee) };
    });
  }
  async update(
    userId: string,
    organizationId: string,
    employeeId: string,
    input: Record<string, unknown>,
  ) {
    const data = this.normalize(input);
    return this.tenant(organizationId, async (tx) => {
      const membership = await this.member(tx, userId, organizationId);
      const existing = await tx.employee.findFirst({
        where: { id: employeeId, organizationId, deletedAt: null },
      });
      if (!existing) throw new NotFoundException("employee_not_found");
      await this.validateRefs(tx, organizationId, data);
      if (
        data.firstName !== undefined ||
        data.lastName !== undefined ||
        data.displayName !== undefined
      ) {
        data.displayName =
          data.displayName ||
          `${data.firstName ?? existing.firstName ?? ""} ${data.lastName ?? existing.lastName ?? ""}`.trim() ||
          existing.employeeCode;
      }
      try {
        const updated = await tx.employee.updateMany({
          where: { id: employeeId, organizationId, deletedAt: null },
          data: data as Prisma.EmployeeUncheckedUpdateInput,
        });
        if (updated.count !== 1) throw new NotFoundException("employee_not_found");
        const employee = await tx.employee.findUniqueOrThrow({ where: { id: employeeId } });
        await tx.auditLog.create({
          data: {
            organizationId,
            membershipId: membership.id,
            action: employee.status === "active" ? "employee.updated" : "employee.deactivated",
            subjectType: "employee",
            subjectId: employee.id,
            metadata: { status: employee.status },
          },
        });
        return { ...employee, displayName: this.display(employee) };
      } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002")
          throw new ConflictException("employee_duplicate");
        throw error;
      }
    });
  }

  async remove(userId: string, organizationId: string, employeeId: string): Promise<void> {
    await this.tenant(organizationId, async (tx) => {
      const actor = await this.member(tx, userId, organizationId);
      await tx.$queryRaw(
        Prisma.sql`select id from employees where id = ${employeeId}::uuid and organization_id = ${organizationId}::uuid for update`,
      );
      const employee = await tx.employee.findFirst({
        where: { id: employeeId, organizationId, deletedAt: null },
      });
      if (!employee) throw new NotFoundException("employee_not_found");

      if (employee.membershipId) {
        const target = await tx.organizationMembership.findFirst({
          where: { id: employee.membershipId, organizationId },
          include: { roles: { include: { role: true } } },
        });
        if (!target) throw new ConflictException("employee_membership_invalid");
        if (target.userId === userId)
          throw new ConflictException("employee_self_deletion_forbidden");
        if (target.roles.length !== 1 || target.roles[0]?.role.key !== "employee")
          throw new ConflictException("employee_membership_protected");
        const linkedEmployees = await tx.employee.count({
          where: { organizationId, membershipId: target.id, deletedAt: null },
        });
        if (linkedEmployees !== 1) throw new ConflictException("employee_membership_shared");
        await tx.organizationMembership.update({
          where: { id: target.id },
          data: { status: "revoked" },
        });
      }

      const pending = await tx.employeeInvitation.findMany({
        where: { organizationId, employeeId, status: "pending" },
        select: { id: true, tokenHash: true },
      });
      const now = new Date();
      for (const invitation of pending) {
        await tx.employeeInvitation.update({
          where: { id: invitation.id },
          data: { status: "revoked", revokedAt: now },
        });
        await tx.invitationRegistry.deleteMany({
          where: { organizationId, invitationId: invitation.id, tokenHash: invitation.tokenHash },
        });
      }
      const deleted = await tx.employee.updateMany({
        where: { id: employee.id, organizationId, deletedAt: null },
        data: { deletedAt: now },
      });
      if (deleted.count !== 1) throw new NotFoundException("employee_not_found");
      await tx.auditLog.create({
        data: {
          organizationId,
          membershipId: actor.id,
          action: "employee.deleted",
          subjectType: "employee",
          subjectId: employee.id,
          metadata: {
            employeeCode: employee.employeeCode,
            revokedMembership: Boolean(employee.membershipId),
          },
        },
      });
    });
    this.logger.info({ event: "employee.deleted", organizationId, employeeId }, "employee deleted");
  }
}
