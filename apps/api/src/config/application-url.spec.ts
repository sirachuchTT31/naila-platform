import { describe, expect, it } from "vitest";
import { applicationBaseUrl, applicationUrl } from "./application-url";

describe("trusted application links", () => {
  it("builds absolute URLs and encodes query values with or without a trailing slash", () => {
    const token = "a+/=?&";
    for (const base of ["https://app.example.test", "https://app.example.test/"]) {
      const result = applicationUrl(base, "/invitations/accept", { token });
      expect(result).toBe("https://app.example.test/invitations/accept?token=a%2B%2F%3D%3F%26");
      expect(new URL(result).searchParams.get("token")).toBe(token);
    }
  });

  it.each([
    undefined,
    "",
    "/relative",
    "ftp://example.test",
    "https://user:pass@example.test",
    "https://example.test/path",
    "https://example.test/?x=1",
  ])("rejects invalid APP_URL configuration", (value) =>
    expect(() => applicationBaseUrl(value)).toThrow(),
  );

  it("requires HTTPS in production and rejects unsafe routes", () => {
    expect(() => applicationBaseUrl("http://app.example.test", true)).toThrow();
    expect(applicationBaseUrl("https://app.example.test", true).origin).toBe(
      "https://app.example.test",
    );
    expect(() =>
      applicationUrl("https://app.example.test", "//evil.example.test" as `/${string}`),
    ).toThrow();
  });
});
