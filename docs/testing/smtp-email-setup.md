# SMTP Email Setup (Planned)

SMTP implementation is planned under `implement-smtp-email-service`; this guide does not activate email delivery.

1. Create a Gmail account dedicated to NaiLa.
2. Enable Google two-step verification.
3. Generate a Gmail App Password for SMTP.
4. Put the App Password only in the local root `.env`; never commit or log it.
5. Use `EMAIL_PROVIDER=mock` for automated tests.
6. Use `smtp.gmail.com` with either port `465`, `SMTP_SECURE=true`, `SMTP_REQUIRE_TLS=false` for implicit TLS, or port `587`, `SMTP_SECURE=false`, `SMTP_REQUIRE_TLS=true` for STARTTLS. The current local setting is port 465.
7. Use a public HTTPS `APP_URL` outside local development. Localhost links work only on the same machine.

Production operators must provide SMTP values through runtime secret injection. The Backoffice never receives SMTP credentials.
