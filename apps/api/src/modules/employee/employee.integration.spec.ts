import { randomUUID } from "node:crypto";
import { assertTestDatabaseEnvironment, loadRootEnvironment } from "@naila/config";
import { PrismaClient } from "@prisma/client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../../main";
import { developmentEmailSender } from "../auth/auth.module";

describe("employee management HTTP integration", () => {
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
    it("creates, validates, filters, updates and isolates employees", async () => {
      const email = `employee-${randomUUID()}@example.test`;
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
        ["Employee A", "Employee B"].map((name) =>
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
      const department = await request(`/api/v1/organizations/${first.id}/departments`, {
        method: "POST",
        headers: auth,
        body: JSON.stringify({ code: "ENG", name: "Engineering" }),
      });
      const departmentId = ((await department.json()) as { id: string }).id;
      const missingName = await request(`/api/v1/organizations/${first.id}/employees`, {
        method: "POST",
        headers: auth,
        body: JSON.stringify({ employeeCode: "E-1", firstName: "Only" }),
      });
      expect(missingName.status).toBe(400);
      const created = await request(`/api/v1/organizations/${first.id}/employees`, {
        method: "POST",
        headers: auth,
        body: JSON.stringify({
          employeeCode: " emp-1 ",
          firstName: "Ada",
          lastName: "Lovelace",
          email: "ada@example.test",
          departmentId,
        }),
      });
      expect(created.status).toBe(201);
      const employee = (await created.json()) as {
        id: string;
        employeeCode: string;
        displayName: string;
        status: string;
      };
      expect(employee.employeeCode).toBe("EMP-1");
      expect(employee.displayName).toBe("Ada Lovelace");
      const duplicate = await request(`/api/v1/organizations/${first.id}/employees`, {
        method: "POST",
        headers: auth,
        body: JSON.stringify({ employeeCode: "EMP-1", firstName: "Grace", lastName: "Hopper" }),
      });
      expect(duplicate.status).toBe(409);
      const sameCodeOtherOrg = await request(`/api/v1/organizations/${second.id}/employees`, {
        method: "POST",
        headers: auth,
        body: JSON.stringify({ employeeCode: "EMP-1", firstName: "Grace", lastName: "Hopper" }),
      });
      expect(sameCodeOtherOrg.status).toBe(201);
      const filtered = await request(
        `/api/v1/organizations/${first.id}/employees?search=ada&status=active&page=1&pageSize=10`,
        { headers: auth },
      );
      expect(filtered.status).toBe(200);
      expect(((await filtered.json()) as { total: number }).total).toBe(1);
      const deactivated = await request(
        `/api/v1/organizations/${first.id}/employees/${employee.id}`,
        { method: "PATCH", headers: auth, body: JSON.stringify({ status: "inactive" }) },
      );
      expect(deactivated.status).toBe(200);
      expect(((await deactivated.json()) as { status: string }).status).toBe("inactive");
      const crossTenantDepartment = await request(`/api/v1/organizations/${second.id}/employees`, {
        method: "POST",
        headers: auth,
        body: JSON.stringify({
          employeeCode: "CROSS-1",
          firstName: "Cross",
          lastName: "Tenant",
          departmentId,
        }),
      });
      expect(crossTenantDepartment.status).toBe(404);
      expect(
        (await request(`/api/v1/organizations/${randomUUID()}/employees`, { headers: auth }))
          .status,
      ).toBe(404);
    });
  });
});
