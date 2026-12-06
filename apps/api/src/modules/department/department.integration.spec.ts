import { randomUUID } from "node:crypto";
import { assertTestDatabaseEnvironment, loadRootEnvironment } from "@naila/config";
import { PrismaClient } from "@prisma/client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../../main";
import { developmentEmailSender } from "../auth/auth.module";

describe("department management HTTP integration", () => {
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
    it("creates, lists, searches, updates and isolates departments", async () => {
      const email = `department-${randomUUID()}@example.test`;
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
      const token = ((await login.json()) as { accessToken: string }).accessToken;
      const auth = { authorization: `Bearer ${token}` };
      const organizations = await Promise.all(
        ["Department A", "Department B"].map((name) =>
          request("/api/v1/organizations", {
            method: "POST",
            headers: auth,
            body: JSON.stringify({ name }),
          }),
        ),
      );
      const first = (await organizations[0]!.json()) as { id: string };
      const second = (await organizations[1]!.json()) as { id: string };
      organizationIds.push(first.id, second.id);
      const created = await request(`/api/v1/organizations/${first.id}/departments`, {
        method: "POST",
        headers: auth,
        body: JSON.stringify({ code: " hr ", name: "Human Resources", description: "People" }),
      });
      expect(created.status).toBe(201);
      const department = (await created.json()) as { id: string; code: string; status: string };
      expect(department.code).toBe("HR");
      const duplicate = await request(`/api/v1/organizations/${first.id}/departments`, {
        method: "POST",
        headers: auth,
        body: JSON.stringify({ code: "HR", name: "Another" }),
      });
      expect(duplicate.status).toBe(409);
      const sameCodeOtherOrg = await request(`/api/v1/organizations/${second.id}/departments`, {
        method: "POST",
        headers: auth,
        body: JSON.stringify({ code: "HR", name: "Other HR" }),
      });
      expect(sameCodeOtherOrg.status).toBe(201);
      const listed = await request(
        `/api/v1/organizations/${first.id}/departments?search=human&page=1&pageSize=10`,
        { headers: auth },
      );
      expect(listed.status).toBe(200);
      expect(((await listed.json()) as { total: number }).total).toBe(1);
      const updated = await request(
        `/api/v1/organizations/${first.id}/departments/${department.id}`,
        {
          method: "PATCH",
          headers: auth,
          body: JSON.stringify({ status: "inactive", name: "People" }),
        },
      );
      expect(updated.status).toBe(200);
      expect(((await updated.json()) as { status: string }).status).toBe("inactive");
      const forbidden = await request(`/api/v1/organizations/${randomUUID()}/departments`, {
        headers: auth,
      });
      expect(forbidden.status).toBe(404);
    });
  });
});
