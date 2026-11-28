import { Module } from "@nestjs/common";
import { PrismaClient } from "@prisma/client";
import { AuthController, MeController } from "./controller";
import { DevelopmentEmailSender } from "./email";
import { AuthService } from "./service";

export const developmentEmailSender = new DevelopmentEmailSender();

@Module({ controllers: [AuthController, MeController], providers: [
  { provide: AuthService, useFactory: () => {
    const url = process.env.NAILA_RUNTIME_DATABASE_URL ?? process.env.DATABASE_URL;
    if (!url) throw new Error("NAILA_RUNTIME_DATABASE_URL or DATABASE_URL is required");
    return new AuthService(new PrismaClient({ datasources: { db: { url } } }), developmentEmailSender);
  } },
] })
export class AuthModule {}
