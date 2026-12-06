import { afterEach, describe, expect, it } from "vitest";
import { generateOtp, otpDigest, otpMatches, otpSecret } from "./otp";
import { renderEmail } from "../email/email.templates";
import { MockEmailProvider } from "../email/email.providers";

const original = process.env.AUTH_OTP_SECRET;
afterEach(() => { if (original === undefined) delete process.env.AUTH_OTP_SECRET; else process.env.AUTH_OTP_SECRET = original; });

describe("email verification OTP", () => {
  it("requires a dedicated server secret", () => {
    delete process.env.AUTH_OTP_SECRET;
    expect(() => otpSecret()).toThrow();
  });
  it("generates six decimal digits and binds the digest to user and challenge", () => {
    process.env.AUTH_OTP_SECRET = "x".repeat(32);
    for (let index = 0; index < 100; index++) expect(generateOtp()).toMatch(/^\d{6}$/);
    const digest = otpDigest("user-a", "challenge-a", "012345");
    expect(otpMatches(digest, otpDigest("user-a", "challenge-a", "012345"))).toBe(true);
    expect(otpMatches(digest, otpDigest("user-b", "challenge-a", "012345"))).toBe(false);
    expect(otpMatches(digest, otpDigest("user-a", "challenge-b", "012345"))).toBe(false);
    expect(otpMatches(digest, otpDigest("user-a", "challenge-a", "12345"))).toBe(false);
  });
  it("renders Thai-first HTML and text without a verification link", async () => {
    const message = { to: "person@example.com", purpose: "verification" as const, token: "012345" };
    const provider = new MockEmailProvider();
    await provider.send(message);
    expect(provider.messages).toEqual([message]);
    const rendered = renderEmail(message, "NaiLa");
    expect(rendered.html).toContain("012345");
    expect(rendered.text).toContain("012345");
    expect(rendered.html).toContain("5 นาที");
    expect(rendered.html).not.toContain("?token=");
  });
  it("keeps password reset and employee invitation emails link based", () => {
    const reset = renderEmail({ to: "person@example.com", purpose: "password-reset", token: "reset", url: "https://app.example.test/reset-password?token=reset" }, "NaiLa");
    const invitation = renderEmail({ to: "person@example.com", purpose: "invitation", token: "invite", url: "https://app.example.test/invitations/accept?token=invite", organizationName: "Example" }, "NaiLa");
    expect(reset.html).toContain("reset-password?token=reset");
    expect(reset.text).toContain("reset-password?token=reset");
    expect(invitation.html).toContain("invitations/accept?token=invite");
    expect(invitation.text).toContain("invitations/accept?token=invite");
  });
});
