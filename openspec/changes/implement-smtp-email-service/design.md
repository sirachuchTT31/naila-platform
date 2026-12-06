# Design

## Module boundary

`AuthModule` and `EmployeeModule` call `EmailService`. They do not import Nodemailer, SMTP transports or templates directly. `EmailModule` selects one provider from validated `EMAIL_PROVIDER` and exposes a small typed contract.

```text
Auth / Employee Invitation
          |
     EmailService
          |
   EmailProvider interface
       /          \
 Gmail SMTP       Mock
```

## Configuration

`EMAIL_PROVIDER`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_REQUIRE_TLS`, `SMTP_USER`, `SMTP_PASSWORD`, `EMAIL_FROM_NAME`, `EMAIL_FROM_ADDRESS` and `APP_URL` are root `.env` server variables. Production receives them through runtime injection. Test mode explicitly selects `mock` and does not require SMTP credentials.

## Delivery behavior

The business transaction commits token creation/status changes first. Email delivery is invoked after commit. On failure, the API preserves the token lifecycle state, emits a sanitized `email.delivery_failed` event with request context, and returns the existing safe API contract. Raw token, address, credential and provider payload values are excluded from logs.

## Localization and templates

Templates provide Thai-first copy with English fallback, NaiLa branding, organization context where appropriate, expiry guidance and a safe action URL. Invitation links use `APP_URL` and must not use localhost outside local development.
