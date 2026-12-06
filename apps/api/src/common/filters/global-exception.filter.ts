import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Injectable,
} from "@nestjs/common";
import { Request, Response } from "express";
import { PinoLogger } from "nestjs-pino";

const sanitize = (value: string): string =>
  value
    .replace(/postgres(?:ql)?:\/\/[^\s]+/gi, "[database-url]")
    .replace(/bearer\s+[^\s]+/gi, "Bearer [redacted]")
    .replace(/(password|token|secret|cookie)\s*[:=]\s*[^\s,;]+/gi, "$1=[redacted]");

@Catch()
@Injectable()
export class GlobalExceptionFilter implements ExceptionFilter {
  constructor(private readonly logger?: PinoLogger) {
    this.logger?.setContext("GlobalExceptionFilter");
  }
  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();
    const request = host.switchToHttp().getRequest<Request>();
    const status =
      exception instanceof HttpException ? exception.getStatus() : HttpStatus.INTERNAL_SERVER_ERROR;
    const raw = exception instanceof HttpException ? exception.getResponse() : undefined;
    const payload =
      exception instanceof HttpException
        ? typeof raw === "string"
          ? { error: raw }
          : raw
        : { error: "internal_server_error" };
    const error = exception instanceof Error ? exception : new Error(String(exception));
    const safePayload =
      payload && typeof payload === "object" ? (payload as Record<string, unknown>) : {};
    const diagnosticMessage =
      exception instanceof HttpException && typeof safePayload.error === "string"
        ? safePayload.error
        : sanitize(error.message);
    const requestId = request.headers["x-request-id"];
    this.logger?.error(
      {
        err: {
          type: error.constructor.name,
          name: error.name,
          message: sanitize(diagnosticMessage),
          stack: error.stack ? sanitize(error.stack) : undefined,
          cause: error.cause instanceof Error ? sanitize(error.cause.message) : undefined,
        },
        event: "http.request.failed",
        requestId,
        method: request.method,
        route: request.originalUrl?.split("?")[0] ?? request.path,
        statusCode: status,
        errorName: error.name,
        errorMessage: sanitize(diagnosticMessage),
        errorCode:
          typeof (exception as { code?: unknown })?.code === "string"
            ? (exception as { code: string }).code
            : undefined,
      },
      "request failed",
    );
    response
      .status(status)
      .json({ error: payload, requestId: request.headers["x-request-id"] ?? undefined });
  }
}
