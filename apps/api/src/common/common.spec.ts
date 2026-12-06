import {
  ArgumentsHost,
  CallHandler,
  ExecutionContext,
  HttpException,
  HttpStatus,
} from "@nestjs/common";
import { of, firstValueFrom } from "rxjs";
import { describe, expect, it, vi } from "vitest";
import { GlobalExceptionFilter } from "./filters/global-exception.filter";
import { ResponseInterceptor } from "./interceptors/response.interceptor";

describe("common HTTP infrastructure", () => {
  it("wraps successful responses in the approved data envelope", async () => {
    const interceptor = new ResponseInterceptor();
    const context = {} as ExecutionContext;
    const handler = { handle: () => of({ id: "user-1" }) } as CallHandler;
    await expect(firstValueFrom(interceptor.intercept(context, handler))).resolves.toEqual({
      data: { id: "user-1" },
    });
  });

  it("maps Nest HTTP exceptions with the request id", () => {
    const body = vi.fn();
    const status = vi.fn(() => ({ json: body }));
    const host = {
      switchToHttp: () => ({
        getResponse: () => ({ status }),
        getRequest: () => ({ headers: { "x-request-id": "req-1" } }),
      }),
    } as unknown as ArgumentsHost;
    new GlobalExceptionFilter().catch(
      new HttpException({ error: "invalid_credentials" }, HttpStatus.UNAUTHORIZED),
      host,
    );
    expect(status).toHaveBeenCalledWith(401);
    expect(body).toHaveBeenCalledWith({
      error: { error: "invalid_credentials" },
      requestId: "req-1",
    });
  });

  it("serializes actual sanitized exception diagnostics once at the boundary", () => {
    const logs: Array<Record<string, unknown>> = [];
    const logger = { setContext: vi.fn(), error: vi.fn((payload) => logs.push(payload)) };
    const body = vi.fn();
    const status = vi.fn(() => ({ json: body }));
    const host = {
      switchToHttp: () => ({
        getResponse: () => ({ status }),
        getRequest: () => ({
          method: "POST",
          path: "/api/v1/auth/register",
          headers: { "x-request-id": "req-log-1" },
        }),
      }),
    } as unknown as ArgumentsHost;
    const scenarios = [
      new HttpException({ error: "invalid_password" }, HttpStatus.BAD_REQUEST),
      new HttpException({ error: "invalid_credentials" }, HttpStatus.UNAUTHORIZED),
      Object.assign(new Error("database connection postgres://secret"), { code: "P1001" }),
      Object.assign(new Error("provider timeout token=raw-token"), { code: "SMTP_TIMEOUT" }),
      new Error("unexpected service failure"),
      Object.assign(new Error("startup configuration failure"), { code: "CONFIG_INVALID" }),
    ];
    for (const scenario of scenarios)
      new GlobalExceptionFilter(logger as never).catch(scenario, host);
    expect(logs).toHaveLength(scenarios.length);
    expect(logs.map((log) => log.errorMessage)).toEqual([
      "invalid_password",
      "invalid_credentials",
      "database connection [database-url]",
      "provider timeout token=[redacted]",
      "unexpected service failure",
      "startup configuration failure",
    ]);
    expect(logs.every((log) => log.requestId === "req-log-1")).toBe(true);
    expect(logs.every((log) => JSON.stringify(log).includes("postgres://secret") === false)).toBe(
      true,
    );
    expect(logs.every((log) => JSON.stringify(log).includes("raw-token") === false)).toBe(true);
    expect(logger.error).toHaveBeenCalledTimes(scenarios.length);
  });
});
