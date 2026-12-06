# Tasks

- [x] Audit existing UI primitives, Sonner availability, API transport, exception filter and auth feedback paths.
- [x] Define stable frontend normalized-error types and Thai-first code/message mapping.
- [x] Implement shared accessible feedback primitives using existing tokens and dependencies.
- [x] Mount one provider in each active frontend application and prevent duplicate notifications.
- [x] Harden/reconcile backend error mapping, validation fields, request IDs and safe structured logging without changing public security behavior.
- [x] Implement the single Pino-compatible exception logging boundary with actual sanitized error details, causes, context, HTTP metadata and no duplicate logging.
- [x] Register Pino through NestJS DI with development pretty output, production JSON, centralized level selection and sensitive-data redaction.
- [x] Make HTTP completion logging authoritative with request ID, sanitized route, status and duration; disable duplicate Pino HTTP logging.
- [x] Use AuthService security events as the first stable `auth.*` logging reference implementation.
- [x] Add controlled exception-boundary tests for invalid registration, invalid login, database, external-provider, unexpected-service and startup failures; verify sanitized messages, request correlation and redaction. Runtime authentication failure logs were also verified; infrastructure failure paths remain controlled test scenarios.
- [x] Apply feedback policy to login, registration, verification, resend and recovery/reset feedback.
- [x] Apply centralized session-expiry and logout presentation without duplicate notifications.
- [ ] Add unit, component, API error normalization, accessibility and responsive tests.
- [ ] Capture success, error, warning, info and field-error screenshots.
- [x] Run authentication regression, workspace lint/typecheck and strict OpenSpec validation; full workspace build remains blocked by Prisma Windows EPERM.
- [ ] Update design, frontend/backend standards, AGENTS.md and shared component documentation with actual evidence.
