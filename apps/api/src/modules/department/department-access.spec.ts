import type { PrismaClient } from "@prisma/client";
import { describe, expect, it, vi } from "vitest";
import { DepartmentService } from "./department.service";

describe("department management access", () => {
  it.each(["employee", "manager"])("denies %s direct list access", async (role) => {
    const tx = {
      $executeRaw: vi.fn(),
      organizationMembership: {
        findFirst: vi.fn(async () => ({ roles: [{ role: { key: role } }] })),
      },
      department: { findMany: vi.fn() },
    };
    const db = {
      $transaction: vi.fn(async (fn: (client: typeof tx) => Promise<unknown>) => fn(tx)),
    } as unknown as PrismaClient;
    const service = new DepartmentService(db, { setContext: vi.fn() } as never);
    await expect(service.list("user", "organization", {})).rejects.toMatchObject({ status: 403 });
    expect(tx.department.findMany).not.toHaveBeenCalled();
  });
});
