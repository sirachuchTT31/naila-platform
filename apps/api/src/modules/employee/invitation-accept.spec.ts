import { ConfigService } from "@nestjs/config";
import type { PrismaClient } from "@prisma/client";
import { describe, expect, it, vi } from "vitest";
import { InvitationService } from "./invitation.service";

describe("invitation acceptance identity boundary", () => {
  it("rejects an unverified email identity before creating membership", async () => {
    const route = { tokenHash: "hash", organizationId: "org", invitationId: "invite" };
    const tx = {
      $executeRaw: vi.fn(),
      $queryRaw: vi.fn(),
      invitationRegistry: { findUnique: vi.fn(async () => route) },
      employeeInvitation: {
        findFirst: vi.fn(async (args: { select?: unknown }) =>
          args.select
            ? { employeeId: "employee" }
            : {
                id: "invite",
                employeeId: "employee",
                status: "pending",
                expiresAt: new Date(Date.now() + 60_000),
                employee: { status: "active", email: "person@example.test" },
              },
        ),
      },
      userIdentity: {
        findFirst: vi.fn(async () => ({
          providerSubject: "person@example.test",
          verifiedAt: new Date(0),
        })),
      },
      organizationMembership: { upsert: vi.fn() },
    };
    const db = {
      invitationRegistry: { findUnique: vi.fn(async () => route) },
      $transaction: vi.fn(async (fn: (client: typeof tx) => Promise<unknown>) => fn(tx)),
    } as unknown as PrismaClient;
    const service = new InvitationService(
      db,
      new ConfigService({ APP_URL: "https://app.example.test" }),
      { setContext: vi.fn() } as never,
      { send: vi.fn() },
    );
    await expect(service.accept("user", "test-token")).rejects.toMatchObject({ status: 401 });
    expect(tx.organizationMembership.upsert).not.toHaveBeenCalled();
  });
  it("assigns only the employee role before linking an accepted invitation", async () => {
    const route = { tokenHash: "hash", organizationId: "org", invitationId: "invite" };
    const tx = {
      $executeRaw: vi.fn(),
      $queryRaw: vi.fn(),
      invitationRegistry: {
        findUnique: vi.fn(async () => route),
        deleteMany: vi.fn(async () => ({ count: 1 })),
      },
      employeeInvitation: {
        findFirst: vi.fn(async (args: { select?: unknown }) =>
          args.select
            ? { employeeId: "employee" }
            : {
                id: "invite",
                employeeId: "employee",
                status: "pending",
                expiresAt: new Date(Date.now() + 60_000),
                employee: { status: "active", deletedAt: null, email: "person@example.test" },
              },
        ),
        update: vi.fn(async () => ({})),
      },
      userIdentity: {
        findFirst: vi.fn(async () => ({
          providerSubject: "person@example.test",
          verifiedAt: new Date(),
        })),
      },
      organizationMembership: {
        upsert: vi.fn(async () => ({ id: "membership", status: "active" })),
      },
      role: { findUnique: vi.fn(async () => ({ id: "employee-role", key: "employee" })) },
      membershipRole: { upsert: vi.fn(async () => ({})) },
      employee: { updateMany: vi.fn(async () => ({ count: 1 })) },
      auditLog: { create: vi.fn(async () => ({})) },
    };
    const db = {
      invitationRegistry: { findUnique: vi.fn(async () => route) },
      $transaction: vi.fn(async (fn: (client: typeof tx) => Promise<unknown>) => fn(tx)),
    } as unknown as PrismaClient;
    const service = new InvitationService(
      db,
      new ConfigService({ APP_URL: "https://app.example.test" }),
      { setContext: vi.fn() } as never,
      { send: vi.fn() },
    );
    await expect(service.accept("user", "test-token")).resolves.toMatchObject({
      membershipId: "membership",
    });
    expect(tx.role.findUnique).toHaveBeenCalledWith({ where: { key: "employee" } });
    expect(tx.membershipRole.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { membershipId_roleId: { membershipId: "membership", roleId: "employee-role" } },
        create: { membershipId: "membership", roleId: "employee-role" },
        update: {},
      }),
    );
    const assignments = tx.membershipRole.upsert.mock.calls.length;
    tx.organizationMembership.upsert.mockResolvedValueOnce({ id: "membership", status: "revoked" });
    await expect(service.accept("user", "test-token")).rejects.toMatchObject({ status: 403 });
    expect(tx.membershipRole.upsert).toHaveBeenCalledTimes(assignments);
  });
});
