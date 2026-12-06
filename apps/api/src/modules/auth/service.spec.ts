import { describe, expect, it } from "vitest";
import { AUTH_POLICY, normalizeEmail, validatePassword } from "./auth.config";
import { DevelopmentEmailSender } from "./auth.email";

describe("authentication policy", () => {
  it("enforces approved password and session lifetimes", () => {
    expect(AUTH_POLICY.passwordMinLength).toBe(10);
    expect(AUTH_POLICY.passwordMaxLength).toBe(128);
    expect(AUTH_POLICY.accessTokenLifetimeSeconds).toBe(900);
    expect(AUTH_POLICY.sessionIdleTimeoutMs).toBe(86400000);
    expect(AUTH_POLICY.sessionAbsoluteLifetimeMs).toBe(604800000);
    expect(() => validatePassword("short")).toThrow();
    expect(() => validatePassword("a".repeat(15))).not.toThrow();
  });
  it("normalizes standard email addresses", () => {
    expect(normalizeEmail(" User@Example.com ")).toBe("user@example.com");
  });
  it("does not enable development email in production", async () => {
    process.env.NODE_ENV = "production";
    const sender = new DevelopmentEmailSender();
    await expect(
      sender.send({ to: "x@example.com", purpose: "verification", token: "x" }),
    ).rejects.toThrow();
    delete process.env.NODE_ENV;
  });
});
