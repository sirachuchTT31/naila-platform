import type { PrismaClient } from "@prisma/client";
import { describe, expect, it, vi } from "vitest";
import { EmployeeService } from "./employee.service";

function setup(targetRoles: string[] = ["employee"], targetUser = "target-user") {
  const tx = {
    $executeRaw: vi.fn(),
    $queryRaw: vi.fn(),
    organizationMembership: {
      findFirst: vi.fn(async (args: { where: { id?: string } }) =>
        args.where.id
          ? {
              id: "target-membership",
              userId: targetUser,
              roles: targetRoles.map((key) => ({ role: { key } })),
            }
          : { id: "actor-membership", roles: [{ role: { key: "hr_admin" } }] },
      ),
      update: vi.fn(async () => ({})),
    },
    employee: {
      findFirst: vi.fn(async () => ({
        id: "employee",
        employeeCode: "E-1",
        membershipId: "target-membership",
      })),
      count: vi.fn(async () => 1),
      updateMany: vi.fn(async () => ({ count: 1 })),
    },
    employeeInvitation: {
      findMany: vi.fn(async () => [{ id: "invite", tokenHash: "hash" }]),
      update: vi.fn(async () => ({})),
    },
    invitationRegistry: { deleteMany: vi.fn(async () => ({ count: 1 })) },
    auditLog: { create: vi.fn(async () => ({})) },
  };
  const db = {
    $transaction: vi.fn(async (fn: (client: typeof tx) => Promise<unknown>) => fn(tx)),
  } as unknown as PrismaClient;
  const logger = { setContext: vi.fn(), info: vi.fn() };
  return { tx, logger, service: new EmployeeService(db, logger as never) };
}

describe("employee deletion", () => {
  it("revokes only the linked employee membership, pending invitation, and employee record", async () => {
    const { tx, service, logger } = setup();
    await service.remove("actor", "organization", "employee");
    expect(tx.organizationMembership.update).toHaveBeenCalledWith({
      where: { id: "target-membership" },
      data: { status: "revoked" },
    });
    expect(tx.employeeInvitation.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "invite" },
        data: expect.objectContaining({ status: "revoked" }),
      }),
    );
    expect(tx.invitationRegistry.deleteMany).toHaveBeenCalledWith({
      where: { organizationId: "organization", invitationId: "invite", tokenHash: "hash" },
    });
    expect(tx.employee.updateMany).toHaveBeenCalledWith({
      where: { id: "employee", organizationId: "organization", deletedAt: null },
      data: { deletedAt: expect.any(Date) },
    });
    expect(tx.auditLog.create).toHaveBeenCalledOnce();
    expect(logger.info).toHaveBeenCalledOnce();
  });

  it.each([["owner"], ["hr_admin"], ["employee", "manager"], []])(
    "rejects protected roles %j without writes",
    async (...roles) => {
      const { tx, service } = setup(roles);
      await expect(service.remove("actor", "organization", "employee")).rejects.toMatchObject({
        status: 409,
      });
      expect(tx.employee.updateMany).not.toHaveBeenCalled();
      expect(tx.organizationMembership.update).not.toHaveBeenCalled();
    },
  );

  it("rejects self deletion", async () => {
    const { tx, service } = setup(["employee"], "actor");
    await expect(service.remove("actor", "organization", "employee")).rejects.toMatchObject({
      status: 409,
    });
    expect(tx.employee.updateMany).not.toHaveBeenCalled();
  });

  it("returns 404 for absent and already deleted records", async () => {
    const { tx, service } = setup();
    tx.employee.findFirst.mockResolvedValueOnce(null as never);
    await expect(service.remove("actor", "organization", "employee")).rejects.toMatchObject({
      status: 404,
    });
    expect(tx.auditLog.create).not.toHaveBeenCalled();
  });

  it.each(["employee", "manager"])("denies %s role access to management", async (role) => {
    const { tx, service } = setup();
    tx.organizationMembership.findFirst.mockResolvedValueOnce({
      id: "actor-membership",
      roles: [{ role: { key: role } }],
    });
    await expect(service.list("actor", "organization", {})).rejects.toMatchObject({ status: 403 });
    expect(tx.employee.findFirst).not.toHaveBeenCalled();
  });

  it("denies roleless organization membership access", async () => {
    const { tx, service } = setup();
    tx.organizationMembership.findFirst.mockResolvedValueOnce({
      id: "actor-membership",
      roles: [],
    });
    await expect(service.list("actor", "organization", {})).rejects.toMatchObject({ status: 403 });
  });

  it("does not report deletion success when the transaction rejects", async () => {
    const { tx, service, logger } = setup();
    tx.auditLog.create.mockRejectedValueOnce(new Error("audit write failed"));
    await expect(service.remove("actor", "organization", "employee")).rejects.toThrow(
      "audit write failed",
    );
    expect(logger.info).not.toHaveBeenCalled();
  });

  it("does not return or update a deleted employee", async () => {
    const { tx, service } = setup();
    tx.employee.findFirst.mockResolvedValue(null as never);
    await expect(service.detail("actor", "organization", "employee")).rejects.toMatchObject({
      status: 404,
    });
    await expect(
      service.update("actor", "organization", "employee", { firstName: "Changed" }),
    ).rejects.toMatchObject({ status: 404 });
    expect(tx.employee.updateMany).not.toHaveBeenCalled();
  });
});
