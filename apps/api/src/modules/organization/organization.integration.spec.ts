import { randomUUID } from "node:crypto";
import { assertTestDatabaseEnvironment, loadRootEnvironment } from "@naila/config";
import { PrismaClient } from "@prisma/client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../../main";
import { developmentEmailSender } from "../auth/auth.module";

describe("organization onboarding HTTP integration", () => {
  loadRootEnvironment("../..", "test");
  assertTestDatabaseEnvironment();
  const suite =
    process.env.NAILA_TEST_RUNTIME_DATABASE_URL && process.env.NAILA_TEST_DDL_DATABASE_URL
      ? describe
      : describe.skip;
  suite("against naila_test", () => {
    let app: Awaited<ReturnType<typeof createApp>>;
    let base = "";
    let ddl: PrismaClient;
    let userId = "";
    let organizationId = "";
    const organizationIds: string[] = [];
    const request = (path: string, init: RequestInit = {}) =>
      fetch(`${base}${path}`, {
        ...init,
        headers: { "content-type": "application/json", ...(init.headers ?? {}) },
      });

    beforeAll(async () => {
      process.env.NODE_ENV = "test";
      process.env.AUTH_EMAIL_PROVIDER = "development";
      process.env.AUTH_JWT_SECRET = "test-only-auth-secret-01234567890123456789";
      process.env.DATABASE_URL = process.env.NAILA_TEST_RUNTIME_DATABASE_URL;
      const ddlUrl = process.env.NAILA_TEST_DDL_DATABASE_URL;
      if (!ddlUrl) throw new Error("NAILA_TEST_DDL_DATABASE_URL is required");
      ddl = new PrismaClient({ datasources: { db: { url: ddlUrl } } });
      developmentEmailSender.messages.length = 0;
      app = await createApp();
      await app.listen(0);
      const address = app.getHttpServer().address();
      base = `http://127.0.0.1:${typeof address === "object" && address ? address.port : 0}`;
    });

    afterAll(async () => {
      for (const id of organizationIds) await ddl.organization.delete({ where: { id } });
      if (userId) await ddl.user.delete({ where: { id: userId } });
      await ddl?.$disconnect();
      await app?.close();
    });

    it("creates an organization, assigns its owner and restricts detail access by membership", async () => {
      const email = `organization-${randomUUID()}@example.test`;
      const password = "correct horse battery staple";
      await request("/api/v1/auth/register", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      const identity = await ddl.userIdentity.findUniqueOrThrow({
        where: { provider_providerSubject: { provider: "email", providerSubject: email } },
      });
      userId = identity.userId;
      const verification = developmentEmailSender.messages.find(
        (message) => message.to === email && message.purpose === "verification",
      );
      await request("/api/v1/auth/email/verify", {
        method: "POST",
        body: JSON.stringify({ token: verification?.token }),
      });
      const login = await request("/api/v1/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      const accessToken = ((await login.json()) as { accessToken: string }).accessToken;
      const created = await request("/api/v1/organizations", {
        method: "POST",
        headers: { authorization: `Bearer ${accessToken}` },
        body: JSON.stringify({ name: "NaiLa Test Organization" }),
      });
      expect(created.status).toBe(201);
      const organization = (await created.json()) as {
        id: string;
        slug: string;
        status: string;
        timezone: string;
      };
      organizationId = organization.id;
      organizationIds.push(organization.id);
      expect(organization.status).toBe("active");
      expect(organization.timezone).toBe("Asia/Bangkok");
      const owner = await ddl.organizationMembership.findFirstOrThrow({
        where: { organizationId, userId },
        include: { roles: { include: { role: true } } },
      });
      expect(owner.roles.map((role) => role.role.key)).toContain("owner");
      const list = await request("/api/v1/organizations", {
        headers: { authorization: `Bearer ${accessToken}` },
      });
      expect(list.status).toBe(200);
      const detail = await request(`/api/v1/organizations/${organizationId}`, {
        headers: { authorization: `Bearer ${accessToken}` },
      });
      expect(detail.status).toBe(200);
      expect(organization.slug).toMatch(/^naila-test-organization-[a-f0-9]{8}$/);
      const concurrentName = `Race ${randomUUID().slice(0, 8)}`;
      const concurrent = await Promise.all([
        request("/api/v1/organizations", {
          method: "POST",
          headers: { authorization: `Bearer ${accessToken}` },
          body: JSON.stringify({ name: concurrentName }),
        }),
        request("/api/v1/organizations", {
          method: "POST",
          headers: { authorization: `Bearer ${accessToken}` },
          body: JSON.stringify({ name: concurrentName }),
        }),
      ]);
      expect(concurrent.map((response) => response.status).sort()).toEqual([201, 201]);
      expect(await ddl.organization.count({ where: { name: concurrentName } })).toBe(2);
    });
  });
});
