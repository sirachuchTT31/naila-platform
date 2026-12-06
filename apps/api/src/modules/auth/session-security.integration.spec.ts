import { randomUUID } from "node:crypto";
import { assertTestDatabaseEnvironment, loadRootEnvironment } from "@naila/config";
import { PrismaClient } from "@prisma/client";
import * as argon2 from "argon2";
import { decodeJwt } from "jose";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../../main";

function loadEnv(): void {
  loadRootEnvironment("../..", "test");
  assertTestDatabaseEnvironment();
}
type Login = {
  accessToken: string;
  cookie: string;
  csrf: string;
  refresh: string;
  sessionId: string;
};

describe("session security HTTP integration", () => {
  loadEnv();
  const enabled = Boolean(
    process.env.NAILA_TEST_RUNTIME_DATABASE_URL && process.env.NAILA_TEST_DDL_DATABASE_URL,
  );
  const suite = enabled ? describe : describe.skip;
  suite("against naila_test", () => {
    let app: Awaited<ReturnType<typeof createApp>>;
    let base: string;
    let ddl: PrismaClient;
    const users: string[] = [];
    const password = "correct horse battery staple";
    const call = (path: string, init: RequestInit = {}) =>
      fetch(`${base}${path}`, {
        ...init,
        headers: { "content-type": "application/json", ...(init.headers ?? {}) },
      });
    const login = async (email: string): Promise<Login> => {
      const response = await call("/api/v1/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      expect(response.status).toBe(201);
      const cookies = response.headers.getSetCookie();
      const refreshPair = cookies.find((value) => value.startsWith("naila_refresh="));
      const csrfPair = cookies.find((value) => value.startsWith("naila_csrf="));
      if (!refreshPair || !csrfPair) throw new Error("session cookies missing");
      const refreshCookie = refreshPair.split(";", 1)[0];
      const csrfCookie = csrfPair.split(";", 1)[0];
      if (!refreshCookie || !csrfCookie) throw new Error("session cookie parts missing");
      const payload = (await response.json()) as { accessToken: string };
      const sessionId = decodeJwt(payload.accessToken).sid;
      if (typeof sessionId !== "string") throw new Error("session id missing");
      return {
        accessToken: payload.accessToken,
        cookie: cookies.map((value) => value.split(";", 1)[0]).join("; "),
        csrf: csrfCookie.slice(11),
        refresh: refreshCookie.slice("naila_refresh=".length),
        sessionId,
      };
    };
    beforeAll(async () => {
      process.env.NODE_ENV = "test";
      process.env.AUTH_EMAIL_PROVIDER = "development";
      process.env.AUTH_JWT_SECRET = "test-only-auth-secret-01234567890123456789";
      process.env.DATABASE_URL = process.env.NAILA_TEST_RUNTIME_DATABASE_URL;
      const ddlUrl = process.env.NAILA_TEST_DDL_DATABASE_URL;
      if (!ddlUrl) throw new Error("NAILA_TEST_DDL_DATABASE_URL is required");
      ddl = new PrismaClient({ datasources: { db: { url: ddlUrl } } });
      app = await createApp();
      await app.listen(0);
      const address = app.getHttpServer().address();
      base = `http://127.0.0.1${typeof address === "object" && address ? `:${address.port}` : ""}`;
      for (const id of [randomUUID(), randomUUID()]) {
        users.push(id);
        await ddl.user.create({
          data: {
            id,
            identities: {
              create: {
                provider: "email",
                providerSubject: `session-${id}@example.test`,
                verifiedAt: new Date(),
              },
            },
            credentials: {
              create: { passwordHash: await argon2.hash(password, { type: argon2.argon2id }) },
            },
          },
        });
      }
    });
    afterAll(async () => {
      for (const userId of users) {
        await ddl.authSecurityEvent.deleteMany({ where: { userId } });
        await ddl.authSession.deleteMany({ where: { userId } });
        await ddl.user.delete({ where: { id: userId } });
      }
      await ddl?.$disconnect();
      await app?.close();
    });

    it("rotates concurrently, detects replay and revokes the token family", async () => {
      const email = `session-${users[0]!}@example.test`;
      const first = await login(email);
      const headers = { cookie: first.cookie, "x-csrf-token": first.csrf };
      const results = await Promise.all([
        call("/api/v1/auth/refresh", { method: "POST", headers }),
        call("/api/v1/auth/refresh", { method: "POST", headers }),
      ]);
      expect(results.map((result) => result.status).sort()).toEqual([201, 401].sort());
      const replay = await call("/api/v1/auth/refresh", { method: "POST", headers });
      expect(replay.status).toBe(401);
      const active = await ddl.authRefreshToken.count({
        where: {
          familyId: (
            await ddl.authRefreshToken.findFirstOrThrow({ where: { sessionId: first.sessionId } })
          ).familyId,
          status: "active",
        },
      });
      expect(active).toBe(0);
    });

    it("rejects cross-user session access and rejects revoked access tokens", async () => {
      const first = await login(`session-${users[0]!}@example.test`);
      const second = await login(`session-${users[1]!}@example.test`);
      const crossUser = await call(`/api/v1/auth/sessions/${second.sessionId}`, {
        method: "DELETE",
        headers: { authorization: `Bearer ${first.accessToken}` },
      });
      expect(crossUser.status).toBe(403);
      const logoutAll = await call("/api/v1/auth/logout-all", {
        method: "POST",
        headers: {
          authorization: `Bearer ${first.accessToken}`,
          cookie: first.cookie,
          "x-csrf-token": first.csrf,
        },
      });
      expect(logoutAll.status).toBe(204);
      const revoked = await call("/api/v1/me", {
        headers: { authorization: `Bearer ${first.accessToken}` },
      });
      expect(revoked.status).toBe(401);
      const events = await ddl.authSecurityEvent.count({
        where: { userId: users[0]!, eventType: "logout_all", outcome: "success" },
      });
      expect(events).toBeGreaterThanOrEqual(1);
    });

    it("revokes a single session and enforces absolute expiry", async () => {
      const first = await login(`session-${users[0]!}@example.test`);
      const revoked = await call(`/api/v1/auth/sessions/${first.sessionId}`, {
        method: "DELETE",
        headers: { authorization: `Bearer ${first.accessToken}` },
      });
      expect(revoked.status).toBe(200);
      const denied = await call("/api/v1/me", {
        headers: { authorization: `Bearer ${first.accessToken}` },
      });
      expect(denied.status).toBe(401);
      const second = await login(`session-${users[0]!}@example.test`);
      await ddl.authSession.update({
        where: { id: second.sessionId },
        data: { expiresAt: new Date(Date.now() - 1_000) },
      });
      const expired = await call("/api/v1/me", {
        headers: { authorization: `Bearer ${second.accessToken}` },
      });
      expect(expired.status).toBe(401);
    });

    it("enforces idle timeout and throttles activity writes", async () => {
      const first = await login(`session-${users[0]!}@example.test`);
      const before = await ddl.authSession.findUniqueOrThrow({ where: { id: first.sessionId } });
      await ddl.authSession.update({
        where: { id: first.sessionId },
        data: { lastActivityAt: new Date(Date.now() - 6 * 60 * 1000) },
      });
      const active = await call("/api/v1/me", {
        headers: { authorization: `Bearer ${first.accessToken}` },
      });
      expect(active.status).toBe(200);
      const touched = await ddl.authSession.findUniqueOrThrow({ where: { id: first.sessionId } });
      expect(touched.lastActivityAt.getTime()).toBeGreaterThan(before.lastActivityAt.getTime());
      await ddl.authSession.update({
        where: { id: first.sessionId },
        data: { lastActivityAt: new Date(Date.now() - 25 * 60 * 60 * 1000) },
      });
      const idle = await call("/api/v1/me", {
        headers: { authorization: `Bearer ${first.accessToken}` },
      });
      expect(idle.status).toBe(401);
    });
  });
});
