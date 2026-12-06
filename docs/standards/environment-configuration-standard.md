# Environment Configuration Standard

The repository owns exactly two first-party environment files: `.env` for local development and `.env.example` as the placeholder template. Application and package directories must not contain first-party environment files.

NestJS loads only the root `.env` outside production; production requires runtime injection and loads no local files. Non-Nest tooling uses `@naila/config` and the root `.env`. `DATABASE_URL` is the sole application database connection variable. Migration and isolated-test credentials are explicit operation inputs, never application fallbacks.

`.env` is the sole local source and `.env.example` contains placeholders only. Production uses runtime injection only. Database operations verify database name and role before execution; no operation silently falls back to `naila_poc`.

Backoffice development loads the root `.env` through `next.config.ts`. `NEXT_PUBLIC_API_URL` is the explicit public NestJS API origin; generated client operations use relative paths and the Backoffice transport supplies this origin. Production builds require the public URL injected at build time. No generated artifact embeds a local host.

`APP_URL` is the backend-owned canonical Backoffice origin for outbound invitation, password-reset and future LINE notification links. Set it to an absolute HTTP(S) origin in root `.env`; production requires HTTPS. API startup rejects missing, relative, credential-bearing, path-bearing or otherwise invalid values. It never derives these links from request Host headers or `NEXT_PUBLIC_API_URL`. Include no trailing path; a trailing slash is accepted. Links containing localhost work only on the same development machine.

## SMTP email configuration

The following server-only variables are reserved for the centralized Email module:

`AUTH_OTP_SECRET` is a separate server-only secret of at least 32 bytes for email OTP digests. Configure it in ignored root `.env` for local development and inject it at runtime in production. Never reuse a public `NEXT_PUBLIC_*` value, print it, or commit it.

```ini
EMAIL_PROVIDER=smtp
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_SECURE=true
SMTP_REQUIRE_TLS=false
SMTP_USER=
SMTP_PASSWORD=
EMAIL_FROM_NAME=นายลา
EMAIL_FROM_ADDRESS=
APP_URL=http://localhost:3000
```

SMTP port 465 uses implicit TLS with `SMTP_SECURE=true` and `SMTP_REQUIRE_TLS=false`; port 587 uses STARTTLS with `SMTP_SECURE=false` and `SMTP_REQUIRE_TLS=true`. Other combinations are rejected. `SMTP_PASSWORD` is a Gmail App Password, never the account password. SMTP credentials must not use `NEXT_PUBLIC_*`, must not be sent to the browser, and must not be logged. Production requires runtime injection and a public HTTPS `APP_URL`; localhost links are for the same development machine only. The provider must be explicitly set to `mock` by test tooling so automated tests cannot send real email.
