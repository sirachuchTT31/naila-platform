import "reflect-metadata";
import { Body, Controller, Get, Headers, HttpCode, Module, Post, Req } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { NextFunction, Request, Response } from "express";
import { createLineClient, readMessagingStatus } from "./line/gateway";
import { readLineConfig } from "./line/config";
import { eventKey, verifyLineSignature } from "./line/security";
import { AuthModule } from "./auth/module";

@Controller()
class ApiController {
  private readonly seen = new Set<string>();
  @Get("health") health() { return { status: "ok", service: "api-poc" }; }
  @Get("api/v1/line/status") async status() { const config = readLineConfig(); return readMessagingStatus(createLineClient(config), config.LINE_MESSAGING_CHANNEL_ACCESS_TOKEN); }
  @Post("api/v1/line/webhook") @HttpCode(200)
  webhook(@Req() request: Request, @Headers("x-line-signature") signature: string | undefined, @Body() body: { events?: Array<{ webhookEventId?: string; timestamp?: number; type: string; source?: { userId?: string } }> }) {
    const config = readLineConfig();
    const rawBody = (request as Request & { rawBody?: Buffer }).rawBody ?? Buffer.from(JSON.stringify(body));
    if (!verifyLineSignature(rawBody, signature, config.LINE_MESSAGING_CHANNEL_SECRET)) return { accepted: false };
    const routed = (body.events ?? []).filter((event) => { const key = eventKey(event); if (this.seen.has(key)) return false; this.seen.add(key); return true; });
    return { accepted: true, routed: routed.map((event) => event.type), ignoredDuplicates: (body.events?.length ?? 0) - routed.length };
  }
}

@Module({ imports: [AuthModule], controllers: [ApiController] }) export class AppModule {}

export async function createApp() {
  const app = await NestFactory.create(AppModule, { rawBody: true });
  const allowedOrigins = (process.env.AUTH_CORS_ORIGINS ?? "http://localhost:3000").split(",").map((origin) => origin.trim()).filter(Boolean);
  app.enableCors({ origin: allowedOrigins, credentials: true });
  const requests = new Map<string, { count: number; resetAt: number }>();
  app.use((request: Request, response: Response, next: NextFunction) => {
    if (!request.path.startsWith("/api/v1/auth")) return next();
    const now = Date.now(); const key = `${request.ip}:${request.path}`; const current = requests.get(key);
    const state = !current || current.resetAt <= now ? { count: 0, resetAt: now + 60_000 } : current;
    state.count += 1; requests.set(key, state);
    if (state.count > 30) return response.status(429).json({ error: "rate_limited" });
    return next();
  });
  return app;
}

async function bootstrap() { const app = await createApp(); await app.listen(4000); }
if (process.env.NODE_ENV !== "test") void bootstrap();
