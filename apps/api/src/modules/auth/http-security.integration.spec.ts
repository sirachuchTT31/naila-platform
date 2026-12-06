import { randomUUID } from "node:crypto";
import { assertTestDatabaseEnvironment, loadRootEnvironment } from "@naila/config";
import { PrismaClient } from "@prisma/client";
import * as argon2 from "argon2";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../../main";
import { DevelopmentEmailSender } from "./auth.email";

function loadEnv(): void {
  loadRootEnvironment("../..", "test");
  assertTestDatabaseEnvironment();
}

describe("HTTP security integration", () => {
  loadEnv();
  const enabled = Boolean(
    process.env.NAILA_TEST_RUNTIME_DATABASE_URL && process.env.NAILA_TEST_DDL_DATABASE_URL,
  );
  const suite = enabled ? describe : describe.skip;
  suite("against naila_test", () => {
    let app: Awaited<ReturnType<typeof createApp>>;
    let base: string;
    let ddl: PrismaClient;
    let userId: string;
    let accessToken: string;
    let cookie: string;
    const email = `security-${randomUUID()}@example.test`;
    const password = "correct horse battery staple";
    const call = (path: string, init: RequestInit = {}) =>
      fetch(`${base}${path}`, {
        ...init,
        headers: { "content-type": "application/json", ...(init.headers ?? {}) },
      });
    beforeAll(async () => {
      process.env.NODE_ENV = "test";
      process.env.AUTH_EMAIL_PROVIDER = "development";
      process.env.AUTH_JWT_SECRET = "test-only-auth-secret-01234567890123456789";
      process.env.DATABASE_URL = process.env.NAILA_TEST_RUNTIME_DATABASE_URL;
      process.env.AUTH_CORS_ORIGINS = "http://localhost:3000";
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
      app = await createApp();
      await app.listen(0);
      const address = app.getHttpServer().address();
      base = `http://127.0.0.1${typeof address === "object" && address ? `:${address.port}` : ""}`;
      const login = await call("/api/v1/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      expect(login.status).toBe(201);
      accessToken = ((await login.json()) as { accessToken: string }).accessToken;
      const cookies = login.headers.getSetCookie();
      cookie = cookies.map((value) => value.split(";", 1)[0]).join("; ");
      const csrfPair = cookies.find((value) => value.startsWith("naila_csrf="));
      if (!csrfPair) throw new Error("csrf cookie missing");
      const csrfPart = csrfPair.split(";", 1)[0];
      if (!csrfPart) throw new Error("csrf cookie part missing");
      void csrfPart;
    });
    afterAll(async () => {
      await ddl.authSecurityEvent.deleteMany({ where: { userId } });
      await ddl.authSession.deleteMany({ where: { userId } });
      await ddl.user.delete({ where: { id: userId } });
      await ddl.$disconnect();
      await app.close();
    });

    it("sets secure cookie attributes", async () => {
      const response = await call("/api/v1/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      const setCookies = response.headers.getSetCookie();
      expect(
        setCookies.some((value) => /naila_refresh=.*HttpOnly.*Secure.*SameSite=Strict/.test(value)),
      ).toBe(true);
      expect(setCookies.some((value) => /naila_csrf=.*Secure.*SameSite=Strict/.test(value))).toBe(
        true,
      );
    });
    it("requires CSRF for cookie-authenticated state changes", async () => {
      const refresh = await call("/api/v1/auth/refresh", { method: "POST", headers: { cookie } });
      expect(refresh.status).toBe(403);
      const logout = await call("/api/v1/auth/logout", { method: "POST", headers: { cookie } });
      expect(logout.status).toBe(403);
      const logoutAll = await call("/api/v1/auth/logout-all", {
        method: "POST",
        headers: { cookie, authorization: `Bearer ${accessToken}` },
      });
      expect(logoutAll.status).toBe(403);
    });
    it("accepts configured CORS origins and rejects other origins", async () => {
      const allowed = await call("/api/v1/auth/login", {
        method: "OPTIONS",
        headers: { origin: "http://localhost:3000", "access-control-request-method": "POST" },
      });
      expect(allowed.status).toBe(204);
      expect(allowed.headers.get("access-control-allow-origin")).toBe("http://localhost:3000");
      const rejected = await call("/api/v1/auth/login", {
        method: "OPTIONS",
        headers: { origin: "https://evil.example", "access-control-request-method": "POST" },
      });
      expect(rejected.headers.get("access-control-allow-origin")).toBeNull();
    });
    it("rate limits authentication endpoints", async () => {
      const responses = await Promise.all(
        Array.from({ length: 35 }, () =>
          call("/api/v1/auth/register", {
            method: "POST",
            body: JSON.stringify({ email, password }),
          }),
        ),
      );
      expect(responses.some((response) => response.status === 429)).toBe(true);
    });
    it("prevents account enumeration and records no raw secrets", async () => {
      const knownStart = performance.now();
      const existing = await call("/api/v1/auth/password/forgot", {
        method: "POST",
        body: JSON.stringify({ email }),
      });
      const knownElapsed = performance.now() - knownStart;
      const unknownStart = performance.now();
      const unknown = await call("/api/v1/auth/password/forgot", {
        method: "POST",
        body: JSON.stringify({ email: "unknown@example.test" }),
      });
      const unknownElapsed = performance.now() - unknownStart;
      expect(existing.status).toBe(202);
      expect(unknown.status).toBe(202);
      expect(await existing.text()).toBe(await unknown.text());
      expect(knownElapsed).toBeGreaterThanOrEqual(45);
      expect(unknownElapsed).toBeGreaterThanOrEqual(45);
      expect(
        Math.max(knownElapsed, unknownElapsed) / Math.min(knownElapsed, unknownElapsed),
      ).toBeLessThan(3);
      const events = await ddl.authSecurityEvent.findMany({
        where: { userId },
        orderBy: { createdAt: "desc" },
      });
      const serialized = JSON.stringify(events);
      expect(serialized).not.toContain(password);
      expect(serialized).not.toContain("naila_refresh");
    });
    it("rejects the development email adapter in production", async () => {
      const sender = new DevelopmentEmailSender();
      const previous = process.env.NODE_ENV;
      process.env.NODE_ENV = "production";
      await expect(
        sender.send({ to: email, purpose: "verification", token: "test-token" }),
      ).rejects.toThrow();
      process.env.NODE_ENV = previous;
    });
  });
});
