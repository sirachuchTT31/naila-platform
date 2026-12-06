import { Module } from "@nestjs/common";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { PinoLogger } from "nestjs-pino";
import { DevelopmentEmailSender, createEmailProvider } from "./email.providers";
import { EmailService } from "./email.service";
import type { EmailProvider } from "./email.types";

export const EMAIL_SENDER = "EMAIL_SENDER";
export const emailProvider = new DevelopmentEmailSender();

@Module({
  imports: [ConfigModule],
  providers: [
    {
      provide: EMAIL_SENDER,
      inject: [ConfigService, PinoLogger],
      useFactory: (config: ConfigService, logger: PinoLogger) =>
        createEmailProvider(config, logger, emailProvider),
    },
    {
      provide: EmailService,
      inject: [EMAIL_SENDER, PinoLogger, ConfigService],
      useFactory: (provider: EmailProvider, logger: PinoLogger, config: ConfigService) =>
        new EmailService(provider, logger, config),
    },
  ],
  exports: [EMAIL_SENDER, EmailService],
})
export class EmailModule {}
