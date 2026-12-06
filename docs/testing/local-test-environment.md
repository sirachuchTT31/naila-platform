# Local Authentication Test Environment

Integration and database regression tests are explicit operations and fail closed unless both
authorized operation variables are supplied in the root `.env` process environment:

```powershell
NAILA_TEST_RUNTIME_DATABASE_URL="postgresql://<runtime-role>:<password>@localhost:5432/naila_test?schema=public"
NAILA_TEST_DDL_DATABASE_URL="postgresql://<ddl-role>:<password>@localhost:5432/naila_test?schema=public"
```

The application itself uses only root `DATABASE_URL`. Test URLs are never application fallbacks
and are used only by explicitly invoked test/fixture commands. Do not create test environment files.

Before destructive fixture cleanup, the harness must verify that both URLs target database `naila_test` and that the roles are the authorized test runtime/DDL roles. No replacement credentials are created by the test runner.

The shared `@naila/config` loader validates both URLs, database name and approved role names before destructive fixture operations.

## SMTP development setup (planned)

SMTP implementation is not yet active. When `implement-smtp-email-service` is approved, create a dedicated Gmail account, enable two-step verification, generate a Gmail App Password, and place it only in the local root `.env`. Do not use the Gmail account password. Use `EMAIL_PROVIDER=mock` for automated tests. A localhost invitation or verification link can be opened only on the machine running Backoffice; deployed environments must use a public HTTPS `APP_URL`.
