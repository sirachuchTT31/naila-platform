import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { PinoLogger } from "nestjs-pino";
import type { AuthEmailSender, EmailMessage, EmailProvider } from "./email.types";
import { applicationUrl } from "../../config/application-url";

@Injectable()
export class EmailService implements AuthEmailSender {
  constructor(
    private readonly provider: EmailProvider,
    private readonly logger: PinoLogger,
    private readonly config: ConfigService,
  ) {
    this.logger.setContext("EmailService");
  }
  async send(message: EmailMessage): Promise<void> {
    const url =
      message.purpose === "verification"
        ? undefined
        : applicationUrl(
            this.config.get<string>("APP_URL"),
            message.purpose === "invitation" ? "/invitations/accept" : "/reset-password",
            { token: message.token },
            this.config.get<string>("NODE_ENV") === "production",
          );
    try {
      await this.provider.send(url ? { ...message, url } : message);
      this.logger.info({ event: "email.delivered", purpose: message.purpose }, "email delivered");
    } catch (error) {
      this.logger.warn(
        { err: error, event: "email.delivery_failed", purpose: message.purpose },
        "email delivery failed",
      );
      throw error;
    }
  }
}
