import { afterEach, describe, expect, it, vi } from "vitest";
import { authApi } from "./api";

describe("Backoffice auth API boundary", () => {
  afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); delete process.env.NEXT_PUBLIC_API_URL; });

  it("sends credentials with the server-managed cookie session", async () => {
    process.env.NEXT_PUBLIC_API_URL = "https://api.example.test";
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify({ accepted: true }), { status: 202 }));
    vi.stubGlobal("fetch", fetchMock);
    await authApi.register({ email: "user@example.test", password: "correct horse battery" });
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining("/api/v1/auth/register"),
      expect.objectContaining({ credentials: "include", method: "POST" }),
    );
    expect(fetchMock.mock.calls[0]?.[1]?.body).toContain("user@example.test");
  });
  it.each([
    [400, "invalid_or_expired_otp", "รหัสยืนยันไม่ถูกต้องหรือหมดอายุแล้ว"],
    [429, "rate_limited", "มีการทำรายการบ่อยเกินไป กรุณารอสักครู่แล้วลองใหม่"],
    [503, "email_delivery_failed", "ส่งอีเมลไม่สำเร็จ กรุณาลองส่งรหัสอีกครั้ง"],
  ])("preserves HTTP %i, %s and request correlation", async (status, code, message) => {
    process.env.NEXT_PUBLIC_API_URL = "https://api.example.test";
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ error: { error: code, fields: { otp: "invalid" } }, requestId: "req-123" }), { status }));
    vi.stubGlobal("fetch", fetchMock);
    await expect(authApi.verify({ email: "person@example.test", otp: "000001" })).rejects.toMatchObject({ details: { status, code, message, requestId: "req-123", fieldErrors: { otp: "invalid" } } });
    expect(fetchMock.mock.calls[0]?.[0]).toBe("https://api.example.test/api/v1/auth/email/verify");
  });
  it("fails closed when the API URL is missing", async () => {
    delete process.env.NEXT_PUBLIC_API_URL;
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    await expect(authApi.verify({ email: "person@example.test", otp: "000001" })).rejects.toThrow("NEXT_PUBLIC_API_URL is required");
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
