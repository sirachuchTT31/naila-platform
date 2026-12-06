# api instructions
Read backend, database, auth and relevant domain ADRs. Follow `docs/standards/nestjs-backend-standard.md`. Use NestJS module boundaries, DTO validation, verified tenant context, shared use cases, atomic transactions, global request context, response/error contracts and redacted structured logging.
Use `docs/standards/environment-configuration-standard.md`; the API uses root `DATABASE_URL`, production receives runtime configuration only, and explicitly authorized test operations must fail closed on non-`naila_test` databases or unauthorized roles.
Email delivery must use the centralized Email module and provider interface. Auth and Employee Invitation must not depend directly on Nodemailer or SMTP configuration. SMTP is server-only and test runs must use the mock provider.
## Exception logging

Log actual sanitized exception messages and structured context at the single exception boundary; never replace diagnostic details with only generic text. Include request ID and HTTP operation metadata when available, preserve causes, redact secrets, and keep client responses safe.
