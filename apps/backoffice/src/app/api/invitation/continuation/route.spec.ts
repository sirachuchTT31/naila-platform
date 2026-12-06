import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";

describe("invitation continuation cookie", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    delete process.env.AUTH_JWT_SECRET;
    delete process.env.NEXT_PUBLIC_API_URL;
  });

  it("survives validation and failed acceptance, then clears after success", async () => {
    vi.resetModules();
    process.env.AUTH_JWT_SECRET = "test-only-secret-at-least-32-characters-long";
    process.env.NEXT_PUBLIC_API_URL = "https://api.example.test";
    const fetchMock = vi.fn(async (_url: string, init?: RequestInit) =>
      init?.method === "POST"
        ? new Response(JSON.stringify({ error: "invitation_email_mismatch" }), { status: 403 })
        : new Response(JSON.stringify({ organizationId: "org-123" }), { status: 200 }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const { GET, POST } = await import("./route");
    const start = await GET(
      new NextRequest("http://localhost:3000/api/invitation/continuation?token=test-only-token"),
    );
    expect(start.status).toBe(307);
    const cookie = start.headers.get("set-cookie")?.split(";")[0];
    expect(cookie).toContain("naila_invitation_continuation=");
    const headers = {
      cookie: cookie!,
      authorization: "Bearer test-access-token",
      origin: "http://localhost:3000",
    };
    const check = await GET(
      new NextRequest("http://localhost:3000/api/invitation/continuation", { headers }),
    );
    expect(check.status).toBe(200);
    const failed = await POST(
      new NextRequest("http://localhost:3000/api/invitation/continuation", {
        method: "POST",
        headers,
      }),
    );
    expect(failed.status).toBe(403);
    expect(failed.headers.get("set-cookie")).toBeNull();
    expect(fetchMock.mock.calls.at(-1)?.[1]?.headers).toMatchObject({
      authorization: "Bearer test-access-token",
    });
    fetchMock.mockImplementation(async (_url: string, init?: RequestInit) =>
      init?.method === "POST"
        ? new Response(JSON.stringify({ organizationId: "org-123" }), { status: 201 })
        : new Response(JSON.stringify({ organizationId: "org-123" }), { status: 200 }),
    );
    const accepted = await POST(
      new NextRequest("http://localhost:3000/api/invitation/continuation", {
        method: "POST",
        headers,
      }),
    );
    expect(accepted.status).toBe(201);
    expect(accepted.headers.get("set-cookie")).toContain("Max-Age=0");
  });
});
