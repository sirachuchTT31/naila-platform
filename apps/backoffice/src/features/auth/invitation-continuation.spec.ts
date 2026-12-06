import { afterEach, describe, expect, it, vi } from "vitest";

describe("invitation authentication boundary", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    delete process.env.NEXT_PUBLIC_API_URL;
  });

  it("does not POST acceptance or announce session expiry before first login", async () => {
    vi.resetModules();
    process.env.NEXT_PUBLIC_API_URL = "https://api.example.test";
    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      expect(url).toContain("/api/v1/auth/refresh");
      expect(init?.method).toBe("POST");
      return new Response(JSON.stringify({ error: "csrf_invalid" }), { status: 403 });
    });
    vi.stubGlobal("fetch", fetchMock);
    const { invitationApi, subscribeAuthEvents } = await import("./api");
    const event = vi.fn();
    const unsubscribe = subscribeAuthEvents(event);
    await expect(invitationApi.acceptContinuation()).rejects.toMatchObject({
      details: { code: "invitation_login_required", status: 401 },
    });
    expect(event).not.toHaveBeenCalled();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0]?.[0]).toContain("/api/v1/auth/refresh");
    unsubscribe();
  });

  it("forwards the established bearer token for explicit acceptance", async () => {
    vi.resetModules();
    process.env.NEXT_PUBLIC_API_URL = "https://api.example.test";
    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      expect(init?.method).toBe("POST");
      return url.includes("/auth/login")
        ? new Response(JSON.stringify({ accessToken: "test-access-token" }), { status: 201 })
        : new Response(JSON.stringify({ organizationId: "org-123" }), { status: 201 });
    });
    vi.stubGlobal("fetch", fetchMock);
    const { authApi, invitationApi } = await import("./api");
    await authApi.login({ email: "employee@example.test", password: "valid-password-123" });
    await expect(invitationApi.acceptContinuation()).resolves.toEqual({
      organizationId: "org-123",
    });
    expect(fetchMock.mock.calls[1]?.[0]).toBe("/api/invitation/continuation");
    const headers = fetchMock.mock.calls[1]?.[1]?.headers as Headers;
    expect(headers.get("authorization")).toBe("Bearer test-access-token");
  });

  it("preserves invitation-context errors without attempting a session refresh", async () => {
    vi.resetModules();
    process.env.NEXT_PUBLIC_API_URL = "https://api.example.test";
    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      expect(init?.method).toBe("POST");
      return url.includes("/auth/login")
        ? new Response(JSON.stringify({ accessToken: "test-access-token" }), { status: 201 })
        : new Response(JSON.stringify({ error: "invitation_context_required" }), { status: 401 });
    });
    vi.stubGlobal("fetch", fetchMock);
    const { authApi, invitationApi, subscribeAuthEvents } = await import("./api");
    const event = vi.fn();
    const unsubscribe = subscribeAuthEvents(event);
    await authApi.login({ email: "employee@example.test", password: "valid-password-123" });
    await expect(invitationApi.acceptContinuation()).rejects.toMatchObject({
      details: { code: "invitation_context_required", status: 401 },
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(event).not.toHaveBeenCalled();
    unsubscribe();
  });
});
