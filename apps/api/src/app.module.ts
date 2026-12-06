import { Module } from "@nestjs/common";
import { APP_FILTER, APP_INTERCEPTOR } from "@nestjs/core";
import { ConfigModule } from "@nestjs/config";
import { resolve } from "node:path";
import { AuthModule } from "./modules/auth/auth.module";
import { OrganizationModule } from "./modules/organization/organization.module";
import { DepartmentModule } from "./modules/department/department.module";
import { EmployeeModule } from "./modules/employee/employee.module";
import { HealthController } from "./health/health.controller";
import { LoggerModule } from "nestjs-pino";
import { GlobalExceptionFilter } from "./common/filters/global-exception.filter";
import { LoggingInterceptor } from "./common/interceptors/logging.interceptor";

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      envFilePath:
        process.env.NODE_ENV === "production" ? [] : [resolve(__dirname, "../../../.env")],
    }),
    LoggerModule.forRoot({
      pinoHttp: {
        level: process.env.LOG_LEVEL ?? (process.env.NODE_ENV === "production" ? "info" : "debug"),
        autoLogging: false,
        serializers: {
          req: (request: { method: string; url: string; headers?: Record<string, unknown> }) => ({
            method: request.method,
            url: request.url,
            requestId: request.headers?.["x-request-id"],
          }),
          res: (response: { statusCode: number }) => ({ statusCode: response.statusCode }),
        },
        redact: [
          "req.headers.authorization",
          "req.headers.cookie",
          "password",
          "passwordHash",
          "token",
          "refreshToken",
        ],
        transport:
          process.env.NODE_ENV === "production"
            ? undefined
            : { target: "pino-pretty", options: { colorize: true, singleLine: false } },
      } as never,
    }),
    AuthModule,
    OrganizationModule,
    DepartmentModule,
    EmployeeModule,
  ],
  controllers: [HealthController],
  providers: [
    { provide: APP_FILTER, useClass: GlobalExceptionFilter },
    { provide: APP_INTERCEPTOR, useClass: LoggingInterceptor },
  ],
})
export class AppModule {}
