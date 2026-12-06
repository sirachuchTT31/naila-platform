import { ConfigService } from "@nestjs/config";
import { describe, expect, it, vi } from "vitest";
import { EmailService } from "./email.service";
import { MockEmailProvider, SmtpEmailProvider } from "./email.providers";
import { renderEmail } from "./email.templates";

describe("EmailService", () => {
  const config = new ConfigService({ APP_URL: "http://localhost:3000" });
  const logger = {
    setContext: vi.fn(),
    info: vi.fn(),
    warn: vi.fn(),
  } as never;

  it("uses the business recipient and invitation URL without test-recipient fallback", async () => {
    const provider = new MockEmailProvider();
    const service = new EmailService(provider, logger, config);

    await service.send({
      to: "employee@example.test",
      purpose: "invitation",
      token: "token-value",
      url: "/invitations/accept?token=token-value",
      organizationName: "Example Org",
    });

    expect(provider.messages).toHaveLength(1);
    expect(provider.messages[0]?.to).toBe("employee@example.test");
    expect(provider.messages[0]?.to).not.toBe(process.env.SMTP_TEST_RECIPIENT);
    expect(provider.messages[0]?.url).toBe("http://localhost:3000/invitations/accept?token=token-value");
    const invitation = renderEmail(provider.messages[0]!, "NaiLa");
    const url = "http://localhost:3000/invitations/accept?token=token-value";
    expect(invitation.html).toContain(`href="${url}"`);
    expect(invitation.html).toContain(`เปิดลิงก์นี้:<br>${url}`);
    expect(invitation.text).toContain(url);
  });

  it("uses the trusted frontend origin for password-reset links", async () => {
    const provider = new MockEmailProvider();
    await new EmailService(provider, logger, config).send({
      to: "person@example.test",
      purpose: "password-reset",
      token: "a+/=",
    });
    const message = provider.messages[0]!;
    const expected = "http://localhost:3000/reset-password?token=a%2B%2F%3D";
    expect(message.url).toBe(expected);
    const rendered = renderEmail(message, "NaiLa");
    expect(rendered.html).toContain(`href="${expected}"`);
    expect(rendered.text).toContain(expected);
  });

  it.each([
    [465, true, false],
    [587, false, true],
  ])("accepts the supported SMTP mode %s", (port, secure, requireTls) => {
    expect(
      () =>
        new SmtpEmailProvider(
          "NaiLa",
          "noreply@example.test",
          "smtp.example.test",
          port,
          secure,
          requireTls,
          "smtp-user",
          "smtp-password",
          logger,
        ),
    ).not.toThrow();
  });

  it("rejects insecure or ambiguous SMTP modes", () => {
    expect(
      () =>
        new SmtpEmailProvider(
          "NaiLa",
          "noreply@example.test",
          "smtp.example.test",
          465,
          true,
          true,
          "smtp-user",
          "smtp-password",
          logger,
        ),
    ).toThrow("SMTP configuration must use port 465 TLS or port 587 STARTTLS");
  });
});
