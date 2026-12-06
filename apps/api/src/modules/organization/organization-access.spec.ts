import type { PrismaClient } from "@prisma/client";
import { describe, expect, it, vi } from "vitest";
import { OrganizationService } from "./organization.service";

describe("organization-scoped access", () => {
  it("allows a verified employee to create another organization and assigns Owner only there", async () => {
    const tx = {
      organization: {
        create: vi.fn(async () => ({
          id: "new-org",
          name: "New Org",
          slug: "new-org",
          status: "active",
        })),
      },
      $executeRaw: vi.fn(),
      organizationMembership: { create: vi.fn(async () => ({ id: "new-membership" })) },
      role: { findUnique: vi.fn(async () => ({ id: "owner-role" })) },
      membershipRole: { create: vi.fn(async () => ({})) },
    };
    const db = {
      userIdentity: { findFirst: vi.fn(async () => ({ verifiedAt: new Date() })) },
      $transaction: vi.fn(async (fn: (client: typeof tx) => Promise<unknown>) => fn(tx)),
    } as unknown as PrismaClient;
    const logger = { setContext: vi.fn(), info: vi.fn(), warn: vi.fn() };
    const service = new OrganizationService(db, logger as never);
    await expect(service.create("employee-user", { name: "New Org" })).resolves.toMatchObject({
      id: "new-org",
      roleKeys: ["owner"],
    });
    expect(tx.organizationMembership.create).toHaveBeenCalledWith({
      data: { organizationId: "new-org", userId: "employee-user", status: "active" },
    });
    expect(tx.membershipRole.create).toHaveBeenCalledWith({
      data: { membershipId: "new-membership", roleId: "owner-role" },
    });
    expect(tx.organizationMembership.create).toHaveBeenCalledTimes(1);
  });

  it("returns role keys from each active membership independently", async () => {
    const db = {
      organizationMembership: {
        findMany: vi.fn(async () => [
          { organization: { id: "org-a" }, roles: [{ role: { key: "employee" } }] },
          { organization: { id: "org-b" }, roles: [{ role: { key: "owner" } }] },
        ]),
      },
    } as unknown as PrismaClient;
    const service = new OrganizationService(db, { setContext: vi.fn() } as never);
    await expect(service.list("user")).resolves.toEqual([
      { id: "org-a", roleKeys: ["employee"] },
      { id: "org-b", roleKeys: ["owner"] },
    ]);
    expect(db.organizationMembership.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ roles: { some: {} }, status: "active" }),
      }),
    );
  });
});
