import { createTransport, type Transporter } from "nodemailer";
import { PinoLogger } from "nestjs-pino";
import type { EmailMessage, EmailProvider } from "./email.types";
import { renderEmail } from "./email.templates";
import type { ConfigService } from "@nestjs/config";

export class MockEmailProvider implements EmailProvider {
  readonly messages: EmailMessage[] = [];
  async send(message: EmailMessage): Promise<void> {
    this.messages.push(message);
  }
}

export class DevelopmentEmailSender extends MockEmailProvider {
  override async send(message: EmailMessage): Promise<void> {
    if (process.env.NODE_ENV === "production")
      throw new Error("development email sender is disabled");
    await super.send(message);
  }
}

export class SmtpEmailProvider implements EmailProvider {
  private readonly transporter: Transporter;
  constructor(
    private readonly fromName: string,
    private readonly fromAddress: string,
    host: string,
    port: number,
    secure: boolean,
    requireTls: boolean,
    user: string,
    password: string,
    private readonly logger: PinoLogger,
  ) {
    const implicitTls = port === 465 && secure && !requireTls;
    const startTls = port === 587 && !secure && requireTls;
    if (!implicitTls && !startTls)
      throw new Error("SMTP configuration must use port 465 TLS or port 587 STARTTLS");
    this.transporter = createTransport({
      host,
      port,
      secure,
      requireTLS: startTls,
      tls: { rejectUnauthorized: true },
      auth: { user, pass: password },
    });
  }
  async send(message: EmailMessage): Promise<void> {
    const rendered = renderEmail(message, this.fromName);
    try {
      await this.transporter.sendMail({
        from: `${this.fromName} <${this.fromAddress}>`,
        to: message.to,
        subject: rendered.subject,
        html: rendered.html,
        text: rendered.text,
      });
    } catch (error) {
      this.logger.error(
        { err: error, event: "email.delivery_failed", purpose: message.purpose },
        "email delivery failed",
      );
      throw new Error("email_delivery_failed", { cause: error });
    }
  }
}

export function createEmailProvider(
  config: ConfigService,
  logger: PinoLogger,
  testProvider: EmailProvider = new MockEmailProvider(),
): EmailProvider {
  const mode = config.get<string>("NODE_ENV") ?? process.env.NODE_ENV ?? "development";
  const provider = mode === "test" ? "mock" : config.get<string>("EMAIL_PROVIDER");

  if (provider === "mock") return mode === "test" ? testProvider : new MockEmailProvider();
  if (provider !== "smtp") throw new Error("EMAIL_PROVIDER must be explicitly set to smtp or mock");

  const user = config.get<string>("SMTP_USER");
  const password = config.get<string>("SMTP_PASSWORD");
  const fromAddress = config.get<string>("EMAIL_FROM_ADDRESS");
  const appUrl = config.get<string>("APP_URL");
  if (!user || !password || !fromAddress || !appUrl)
    throw new Error("SMTP email configuration is incomplete");

  return new SmtpEmailProvider(
    config.get<string>("EMAIL_FROM_NAME") ?? "NaiLa",
    fromAddress,
    config.get<string>("SMTP_HOST") ?? "smtp.gmail.com",
    Number(config.get<string>("SMTP_PORT") ?? "587"),
    config.get<string>("SMTP_SECURE") === "true",
    config.get<string>("SMTP_REQUIRE_TLS") === "true",
    user,
    password,
    logger,
  );
}
