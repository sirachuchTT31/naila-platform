# LOG-STD-001 — Backend logging standard

NaiLa backend services use `nestjs-pino` through NestJS dependency injection. Development uses human-readable `pino-pretty`; production uses structured JSON. The configured logger is registered by `LoggerModule`, and one HTTP completion interceptor emits method, sanitized route, request ID, status and duration. Pino automatic request logging is disabled to prevent duplicate events and accidental body/header exposure.

The global exception boundary is authoritative for unexpected HTTP failures. It serializes the actual sanitized error name, message, code, stack and cause with request and operation context. Expected authentication/security events use stable `auth.*` names and do not contain emails, tokens, passwords, cookies or database URLs. Error details are for backend logs only; public responses retain the approved safe envelope.

`AuthService` is the reference implementation. Future modules must use injected `PinoLogger`, stable event names, structured fields and the same redaction policy rather than adding per-method logging wrappers or independent logger configuration.
