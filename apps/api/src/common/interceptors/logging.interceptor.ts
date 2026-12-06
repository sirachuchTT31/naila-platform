import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from "@nestjs/common";
import { Observable } from "rxjs";
import { tap } from "rxjs/operators";
import { PinoLogger } from "nestjs-pino";

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  constructor(private readonly logger: PinoLogger) {
    logger.setContext("http");
  }
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest<{
      method: string;
      originalUrl?: string;
      url: string;
      headers?: Record<string, string | string[] | undefined>;
    }>();
    const response = context.switchToHttp().getResponse<{ statusCode: number }>();
    const started = Date.now();
    return next.handle().pipe(
      tap({
        next: () =>
          this.logger.info(
            {
              event: "http.request.completed",
              requestId: request.headers?.["x-request-id"],
              method: request.method,
              route: request.originalUrl ?? request.url.split("?")[0],
              statusCode: response.statusCode,
              durationMs: Date.now() - started,
            },
            "request completed",
          ),
      }),
    );
  }
}
