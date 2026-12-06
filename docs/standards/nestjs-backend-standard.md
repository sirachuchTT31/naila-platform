# NaiLa NestJS Backend Standard v1.0

All active NestJS backend modules must follow this standard.

## Boundaries

- Controllers own transport concerns and DTO validation.
- Application services own use cases and authorization orchestration.
- Domain code is framework-independent.
- Infrastructure owns Prisma, external providers and raw SQL boundaries.
- Tenant context comes from authenticated, authorized server-side membership.
- Keep database transactions limited to database work and locks. Do not make unnecessary external network calls, including SMTP, inside a transaction. Commit before sending email; handle post-commit delivery failure explicitly and preserve a recovery path.

## Cross-cutting infrastructure

Every application configures environment validation, a global `ValidationPipe`, request IDs, structured Pino logging with sensitive-field redaction, a global exception mapping policy, security headers, explicit CORS and throttling. Response contracts use the approved `data`, `meta` and `error` envelope.

Authentication must preserve Argon2id, session revocation, refresh rotation/replay detection, CSRF and fail-closed guards. Passwords, tokens, cookies, authorization headers and database URLs must never be logged.

Exception logging uses one Pino-compatible boundary. It records the actual sanitized error message, name, code, stack/cause, request ID, module/event context, method, sanitized route, status and duration when available. Expected errors use the configured DEBUG/WARN policy; unexpected, database, external-provider and startup failures use ERROR/FATAL as appropriate. Public responses remain safe and generic where required. Unknown thrown values are handled safely, original causes are retained, and duplicate logging is avoided. Sensitive data including passwords, tokens, cookies, connection strings, SQL parameters and personal data must be redacted.

## Quality

Each active package exposes `build`, `typecheck`, `lint` and `test` scripts where applicable. Tests must validate observable contracts and run against the isolated test database for integration behavior. Deferred applications remain placeholders and must not create invalid workspace tasks.
# Outbound application links

Use the shared application URL builder with validated `APP_URL` for links sent by email or future LINE notifications. Build route paths and query parameters with `URL` and `URLSearchParams`. Never concatenate a relative link, trust a request Host header, or log token-bearing URLs. `NEXT_PUBLIC_API_URL` identifies the API and is not a frontend link origin.
