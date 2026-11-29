import "reflect-metadata";
import { ValidationPipe } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { NextFunction, Request, Response } from "express";
import helmet from "helmet";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import { AppModule } from "./app.module";
import { GlobalExceptionFilter } from "./common/filters/global-exception.filter";
import { validateEnvironment } from "./config/config";
import { RequestContextMiddleware } from "./common/middleware/request-context.middleware";

export async function createApp() {
  validateEnvironment(process.env);
  const app = await NestFactory.create(AppModule, { rawBody: true });
  app.use(helmet());
  app.use(new RequestContextMiddleware().use.bind(new RequestContextMiddleware()));
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  app.useGlobalFilters(new GlobalExceptionFilter());
  SwaggerModule.setup("api/docs", app, createOpenApiDocument(app));
  const allowedOrigins = (process.env.AUTH_CORS_ORIGINS ?? "http://localhost:3000")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
  app.enableCors({ origin: allowedOrigins, credentials: true });
  const requests = new Map<string, { count: number; resetAt: number }>();
  app.use((request: Request, response: Response, next: NextFunction) => {
    if (!request.path.startsWith("/api/v1/auth")) return next();
    const now = Date.now();
    const key = `${request.ip}:${request.path}`;
    const current = requests.get(key);
    const state =
      !current || current.resetAt <= now ? { count: 0, resetAt: now + 60_000 } : current;
    state.count += 1;
    requests.set(key, state);
    if (state.count > 30) return response.status(429).json({ error: "rate_limited" });
    return next();
  });
  return app;
}

export function createOpenApiDocument(app: Parameters<typeof SwaggerModule.createDocument>[0]) {
  const swagger = new DocumentBuilder().setTitle("NaiLa API").setVersion("1.0").build();
  return SwaggerModule.createDocument(app, swagger);
}

async function bootstrap() {
  const app = await createApp();
  await app.listen(4000);
}
if (process.env.NODE_ENV !== "test" && require.main === module) void bootstrap();
