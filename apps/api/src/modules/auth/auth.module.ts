import { Module } from "@nestjs/common";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { PassportModule } from "@nestjs/passport";
import { PrismaClient } from "@prisma/client";
import { emailProvider, EmailModule } from "../email/email.module";
import { AuthController, MeController } from "./auth.controller";
import { AuthService } from "./auth.service";
import { JwtStrategy } from "./jwt.strategy";
import { LocalStrategy } from "./local.strategy";
import { PinoLogger } from "nestjs-pino";

import { EmailService } from "../email/email.service";

export const developmentEmailSender = emailProvider;

@Module({
  imports: [ConfigModule, EmailModule, PassportModule.register({ session: false })],
  controllers: [AuthController, MeController],
  providers: [
    {
      provide: PrismaClient,
      inject: [ConfigService],
      useFactory: (config: ConfigService) =>
        new PrismaClient({
          datasources: {
            db: { url: config.getOrThrow<string>("DATABASE_URL", { infer: true }) },
          },
        }),
    },
    {
      provide: AuthService,
      inject: [PrismaClient, EmailService, PinoLogger],
      useFactory: (db: PrismaClient, mail: EmailService, logger: PinoLogger) =>
        new AuthService(db, mail, logger),
    },
    LocalStrategy,
    JwtStrategy,
  ],
  exports: [AuthService, PrismaClient],
})
export class AuthModule {}
