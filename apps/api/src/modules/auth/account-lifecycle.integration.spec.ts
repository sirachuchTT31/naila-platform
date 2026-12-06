import { randomUUID } from "node:crypto";
import { assertTestDatabaseEnvironment, loadRootEnvironment } from "@naila/config";
import { PrismaClient } from "@prisma/client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../../main";
import { developmentEmailSender } from "./auth.module";

function loadEnv(): void {
  loadRootEnvironment("../..", "test");
  assertTestDatabaseEnvironment();
}

describe("account lifecycle HTTP integration", () => {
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
    const nextPassword = "another correct battery phrase";
    const request = async (path: string, init: RequestInit = {}) =>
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
      for (const userId of users) {
        await ddl.authSecurityEvent.deleteMany({ where: { userId } });
        await ddl.authVerificationToken.deleteMany({ where: { userId } });
        await ddl.authSession.deleteMany({ where: { userId } });
        await ddl.user.delete({ where: { id: userId } });
      }
      await ddl?.$disconnect();
      await app?.close();
    });

    it("registers, verifies email, supports resend and rejects reused verification tokens", async () => {
      const email = `lifecycle-${randomUUID()}@example.test`;
      const registered = await request("/api/v1/auth/register", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      expect(registered.status).toBe(202);
      const user = await ddl.userIdentity.findUniqueOrThrow({
        where: { provider_providerSubject: { provider: "email", providerSubject: email } },
      });
      users.push(user.userId);
      const verification = developmentEmailSender.messages.find(
        (message) => message.to === email && message.purpose === "verification",
      );
      expect(verification).toBeTruthy();
      const verified = await request("/api/v1/auth/email/verify", {
        method: "POST",
        body: JSON.stringify({ token: verification!.token }),
      });
      expect(verified.status).toBe(201);
      const reused = await request("/api/v1/auth/email/verify", {
        method: "POST",
        body: JSON.stringify({ token: verification!.token }),
      });
      expect(reused.status).not.toBe(201);
      const resend = await request("/api/v1/auth/email/resend", {
        method: "POST",
        body: JSON.stringify({ email }),
      });
      expect(resend.status).toBe(202);
    });

    it("recovers and changes password, with expiry and reuse protection", async () => {
      const email = `recovery-${randomUUID()}@example.test`;
      await request("/api/v1/auth/register", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      const user = await ddl.userIdentity.findUniqueOrThrow({
        where: { provider_providerSubject: { provider: "email", providerSubject: email } },
      });
      users.push(user.userId);
      const verify = [...developmentEmailSender.messages]
        .reverse()
        .find((message) => message.to === email && message.purpose === "verification");
      if (!verify) throw new Error("verification message missing");
      await request("/api/v1/auth/email/verify", {
        method: "POST",
        body: JSON.stringify({ token: verify.token }),
      });
      await request("/api/v1/auth/password/forgot", {
        method: "POST",
        body: JSON.stringify({ email }),
      });
      const recovery = [...developmentEmailSender.messages]
        .reverse()
        .find((message) => message.to === email && message.purpose === "password-reset");
      expect(recovery).toBeTruthy();
      const recoveryRecord = await ddl.authVerificationToken.findFirstOrThrow({
        where: { userId: user.userId, purpose: "password_reset" },
      });
      await ddl.authVerificationToken.update({
        where: { id: recoveryRecord.id },
        data: { expiresAt: new Date(Date.now() - 1_000) },
      });
      const expired = await request("/api/v1/auth/password/reset", {
        method: "POST",
        body: JSON.stringify({ token: recovery!.token, password: nextPassword }),
      });
      expect(expired.status).not.toBe(201);
      await request("/api/v1/auth/password/forgot", {
        method: "POST",
        body: JSON.stringify({ email }),
      });
      const validRecovery = [...developmentEmailSender.messages]
        .reverse()
        .find((message) => message.to === email && message.purpose === "password-reset");
      expect(validRecovery).toBeTruthy();
      const reset = await request("/api/v1/auth/password/reset", {
        method: "POST",
        body: JSON.stringify({ token: validRecovery!.token, password: nextPassword }),
      });
      expect(reset.status).toBe(201);
      const reused = await request("/api/v1/auth/password/reset", {
        method: "POST",
        body: JSON.stringify({ token: validRecovery!.token, password }),
      });
      expect(reused.status).not.toBe(201);
      const login = await request("/api/v1/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password: nextPassword }),
      });
      expect(login.status).toBe(201);
      const token = ((await login.json()) as { accessToken: string }).accessToken;
      const changed = await request("/api/v1/auth/password/change", {
        method: "POST",
        headers: { authorization: `Bearer ${token}` },
        body: JSON.stringify({ currentPassword: nextPassword, password }),
      });
      expect(changed.status).toBe(201);
      const oldLogin = await request("/api/v1/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password: nextPassword }),
      });
      expect(oldLogin.status).not.toBe(201);
    });

    it("authenticates a user without organization membership", async () => {
      const email = `nomembership-${randomUUID()}@example.test`;
      await request("/api/v1/auth/register", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      const user = await ddl.userIdentity.findUniqueOrThrow({
        where: { provider_providerSubject: { provider: "email", providerSubject: email } },
      });
      users.push(user.userId);
      const verify = [...developmentEmailSender.messages]
        .reverse()
        .find((message) => message.to === email && message.purpose === "verification");
      if (!verify) throw new Error("verification message missing");
      await request("/api/v1/auth/email/verify", {
        method: "POST",
        body: JSON.stringify({ token: verify.token }),
      });
      const login = await request("/api/v1/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      const accessToken = ((await login.json()) as { accessToken: string }).accessToken;
      const me = await request("/api/v1/me", {
        headers: { authorization: `Bearer ${accessToken}` },
      });
      expect(me.status).toBe(200);
      expect((await me.json()).memberships).toEqual([]);
    });
  });
});
