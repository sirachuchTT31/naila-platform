import { randomUUID } from "node:crypto";
import { assertTestDatabaseEnvironment, loadRootEnvironment } from "@naila/config";
import { PrismaClient } from "@prisma/client";
import * as argon2 from "argon2";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../../main";

function loadLocalEnv(): void {
  loadRootEnvironment("../..", "test");
  assertTestDatabaseEnvironment();
}

describe("authentication HTTP foundation", () => {
  loadLocalEnv();
  const enabled = Boolean(
    process.env.NAILA_TEST_RUNTIME_DATABASE_URL && process.env.NAILA_TEST_DDL_DATABASE_URL,
  );
  const suite = enabled ? describe : describe.skip;
  suite("against naila_test", () => {
    let app: Awaited<ReturnType<typeof createApp>>;
    let base: string;
    let ddl: PrismaClient;
    let userId: string;
    const email = `auth-${randomUUID()}@example.test`;
    const password = "correct horse battery staple";
    beforeAll(async () => {
      process.env.NODE_ENV = "test";
      process.env.AUTH_JWT_SECRET = "test-only-auth-secret-01234567890123456789";
      process.env.DATABASE_URL = process.env.NAILA_TEST_RUNTIME_DATABASE_URL;
      app = await createApp();
      await app.listen(0);
      const address = app.getHttpServer().address();
      base = `http://127.0.0.1:${typeof address === "object" && address ? address.port : 0}`;
      const ddlUrl = process.env.NAILA_TEST_DDL_DATABASE_URL;
      if (!ddlUrl) throw new Error("NAILA_TEST_DDL_DATABASE_URL is required");
      ddl = new PrismaClient({ datasources: { db: { url: ddlUrl } } });
      userId = randomUUID();
      await ddl.user.create({
        data: {
          id: userId,
          identities: {
            create: { provider: "email", providerSubject: email, verifiedAt: new Date() },
          },
          credentials: {
            create: { passwordHash: await argon2.hash(password, { type: argon2.argon2id }) },
          },
        },
      });
    });
    afterAll(async () => {
      await ddl?.authSecurityEvent.deleteMany({ where: { userId } });
      await ddl?.authSession.deleteMany({ where: { userId } });
      await ddl?.user.delete({ where: { id: userId } });
      await ddl?.$disconnect();
      await app?.close();
    });
    it("logs in, rejects missing CSRF, refreshes and exposes current user", async () => {
      const login = await fetch(`${base}/api/v1/auth/login`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      expect(login.status).toBe(201);
      const body = (await login.json()) as { accessToken: string };
      const cookies = login.headers.getSetCookie();
      expect(body.accessToken).toBeTruthy();
      expect(cookies.join(";")).toContain("naila_refresh=");
      const csrfCookie = cookies.find((value) => value.startsWith("naila_csrf="))?.split(";", 1)[0];
      const csrf = csrfCookie?.slice(11);
      const cookie = cookies.map((value) => value.split(";", 1)[0]).join("; ");
      const denied = await fetch(`${base}/api/v1/auth/refresh`, {
        method: "POST",
        headers: { cookie },
      });
      expect(denied.status).toBe(403);
      const refreshed = await fetch(`${base}/api/v1/auth/refresh`, {
        method: "POST",
        headers: { cookie, "x-csrf-token": csrf ?? "" },
      });
      expect(refreshed.status).toBe(201);
      const me = await fetch(`${base}/api/v1/me`, {
        headers: { authorization: `Bearer ${body.accessToken}` },
      });
      expect(me.status).toBe(200);
      expect((await me.json()).id).toBe(userId);
      const events = await ddl.authSecurityEvent.count({ where: { userId } });
      expect(events).toBeGreaterThanOrEqual(2);
    });
  });
});
