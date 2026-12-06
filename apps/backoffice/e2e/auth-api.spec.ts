import { PrismaClient } from "@prisma/client";
import { expect, request, test, type APIRequestContext } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { assertTestDatabaseEnvironment, loadRootEnvironment } from "@naila/config";

function loadTestEnvironment(): void {
  loadRootEnvironment("../..", "test");
  assertTestDatabaseEnvironment();
}

loadTestEnvironment();
const ddl = new PrismaClient({
  datasources: { db: { url: process.env.NAILA_TEST_DDL_DATABASE_URL } },
});
type TestApp = {
  listen: (port: number) => Promise<void>;
  getHttpServer: () => { address: () => { port: number } | null };
  close: () => Promise<void>;
};
let api: TestApp;
let apiContext: APIRequestContext;
let apiBase: string;

test.describe("real API authentication lifecycle", () => {
  test.describe.configure({ mode: "serial" });
  const password = "correct horse battery staple";
  const email = `playwright-${randomUUID()}@example.test`;
  let userId: string;

  test.beforeAll(async () => {
    process.env.NODE_ENV = "test";
    process.env.AUTH_EMAIL_PROVIDER = "development";
    process.env.AUTH_JWT_SECRET = "playwright-test-secret-01234567890123456789";
    process.env.DATABASE_URL = process.env.NAILA_TEST_RUNTIME_DATABASE_URL;
    const main = await import("../../../apps/api/dist/main.js");
    api = await main.createApp();
    await api.listen(0);
    const address = api.getHttpServer().address();
    const port = typeof address === "object" && address ? address.port : 0;
    apiBase = `http://127.0.0.1:${port}`;
    apiContext = await request.newContext({ baseURL: apiBase });
  });

  test.afterAll(async () => {
    if (userId) {
      await ddl.authSecurityEvent.deleteMany({ where: { userId } });
      await ddl.authVerificationToken.deleteMany({ where: { userId } });
      await ddl.authSession.deleteMany({ where: { userId } });
      await ddl.user.delete({ where: { id: userId } });
    }
    await ddl.$disconnect();
    await apiContext?.dispose();
    await api?.close();
  });

  test("registration, verification, login, refresh, protected access and logout", async () => {
    const registered = await apiContext.post("/api/v1/auth/register", {
      data: { email, password },
    });
    expect(registered.status()).toBe(202);
    const identity = await ddl.userIdentity.findUniqueOrThrow({
      where: { provider_providerSubject: { provider: "email", providerSubject: email } },
    });
    userId = identity.userId;
    const emailModule = await import("../../../apps/api/dist/modules/auth/auth.module.js");
    const verification = emailModule.developmentEmailSender.messages.find(
      (message: { to: string; purpose: string }) =>
        message.to === email && message.purpose === "verification",
    );
    expect(verification).toBeTruthy();

    const verified = await apiContext.post("/api/v1/auth/email/verify", {
      data: { token: verification!.token },
    });
    expect(verified.status()).toBe(201);

    const login = await apiContext.post("/api/v1/auth/login", { data: { email, password } });
    expect(login.status()).toBe(201);
    const loginBody = await login.json();
    expect(loginBody.accessToken).toBeTruthy();
    const cookies = await apiContext.storageState();
    const csrf = cookies.cookies.find((cookie) => cookie.name === "naila_csrf")?.value;
    expect(csrf).toBeTruthy();

    const me = await apiContext.get("/api/v1/me", {
      headers: { authorization: `Bearer ${loginBody.accessToken}` },
    });
    expect(me.status()).toBe(200);
    expect((await me.json()).id).toBe(userId);

    const refreshed = await apiContext.post("/api/v1/auth/refresh", {
      headers: { "x-csrf-token": csrf ?? "" },
    });
    expect(refreshed.status()).toBe(201);
    const refreshedCookies = await apiContext.storageState();
    const refreshedCsrf = refreshedCookies.cookies.find(
      (cookie) => cookie.name === "naila_csrf",
    )?.value;

    const loggedOut = await apiContext.post("/api/v1/auth/logout", {
      headers: {
        authorization: `Bearer ${loginBody.accessToken}`,
        "x-csrf-token": refreshedCsrf ?? "",
      },
    });
    expect(loggedOut.status()).toBe(204);
  });

  test("password recovery and reset use the development email adapter", async () => {
    const requested = await apiContext.post("/api/v1/auth/password/forgot", { data: { email } });
    expect(requested.status()).toBe(202);
    const emailModule = await import("../../../apps/api/dist/modules/auth/auth.module.js");
    const reset = [...emailModule.developmentEmailSender.messages].reverse().find(
      (message: { to: string; purpose: string }) => message.to === email && message.purpose === "password-reset",
    );
    expect(reset).toBeTruthy();
    const changed = await apiContext.post("/api/v1/auth/password/reset", {
      data: { token: reset!.token, password: "new correct password" },
    });
    expect(changed.status()).toBe(201);
    const login = await apiContext.post("/api/v1/auth/login", { data: { email, password: "new correct password" } });
    expect(login.status()).toBe(201);
  });

  test("concurrent refreshes do not branch a refresh-token family across tabs", async () => {
    const login = await apiContext.post("/api/v1/auth/login", { data: { email, password: "new correct password" } });
    expect(login.status()).toBe(201);
    const state = await apiContext.storageState();
    const csrf = state.cookies.find((cookie) => cookie.name === "naila_csrf")?.value;
    const tabA = await request.newContext({ baseURL: apiBase, storageState: state });
    const tabB = await request.newContext({ baseURL: apiBase, storageState: state });
    try {
      const [first, second] = await Promise.all([
        tabA.post("/api/v1/auth/refresh", { headers: { "x-csrf-token": csrf ?? "" } }),
        tabB.post("/api/v1/auth/refresh", { headers: { "x-csrf-token": csrf ?? "" } }),
      ]);
      expect([first.status(), second.status()].sort()).toEqual([201, 401]);
      const replay = await tabB.post("/api/v1/auth/refresh", { headers: { "x-csrf-token": csrf ?? "" } });
      expect(replay.status()).toBe(401);
    } finally {
      await tabA.dispose();
      await tabB.dispose();
    }
  });

  test("expired sessions reject previously issued access tokens", async () => {
    const login = await apiContext.post("/api/v1/auth/login", { data: { email, password: "new correct password" } });
    expect(login.status()).toBe(201);
    const accessToken = (await login.json()).accessToken as string;
    await ddl.authSession.updateMany({ where: { userId, status: "active" }, data: { lastActivityAt: new Date(Date.now() - 25 * 60 * 60 * 1000) } });
    const protectedResponse = await apiContext.get("/api/v1/me", { headers: { authorization: `Bearer ${accessToken}` } });
    expect(protectedResponse.status()).toBe(401);
  });
});
