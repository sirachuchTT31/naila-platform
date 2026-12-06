import { ConfigService } from "@nestjs/config";
import type { PrismaClient } from "@prisma/client";
import { describe, expect, it, vi } from "vitest";
import { InvitationService } from "./invitation.service";

describe("invitation links", () => {
  it("returns the same absolute Backoffice URL on create and regenerate and sends it by email", async () => {
    const send = vi.fn();
    const tx = {
      $executeRaw: vi.fn(),
      $queryRaw: vi.fn(),
      organizationMembership: {
        findFirst: vi.fn(async () => ({ id: "member", roles: [{ role: { key: "owner" } }] })),
      },
      employee: {
        findFirst: vi.fn(async () => ({
          status: "active",
          email: "employee@example.test",
          membershipId: null,
        })),
      },
      employeeInvitation: {
        findMany: vi.fn(async () => []),
        create: vi.fn(async (input: { data: { tokenHash: string } }) => ({
          id: "invitation",
          tokenHash: input.data.tokenHash,
        })),
      },
      invitationRegistry: { create: vi.fn() },
      auditLog: { create: vi.fn() },
      organization: { findUniqueOrThrow: vi.fn(async () => ({ name: "Example" })) },
    };
    const db = {
      $transaction: vi.fn(async (fn: (client: typeof tx) => Promise<unknown>) => fn(tx)),
    } as unknown as PrismaClient;
    const config = new ConfigService({ APP_URL: "https://app.example.test/" });
    const logger = { setContext: vi.fn() } as never;
    const service = new InvitationService(db, config, logger, { send });
    for (const action of [service.create.bind(service), service.regenerate.bind(service)]) {
      const result = (await action("user", "org", "employee")) as { invitationUrl: string };
      const url = new URL(result.invitationUrl);
      expect(url.origin).toBe("https://app.example.test");
      expect(url.pathname).toBe("/invitations/accept");
      expect(url.searchParams.get("token")).toMatch(/^[A-Za-z0-9_-]+$/);
      expect(send).toHaveBeenCalledWith(expect.objectContaining({ url: result.invitationUrl }));
    }
    expect(tx.employee.findFirst).toHaveBeenCalledWith({
      where: { id: "employee", organizationId: "org", deletedAt: null },
    });
  });
});
