# Local Authentication Test Environment

Integration and database regression tests fail closed unless both variables are present:

```powershell
NAILA_TEST_RUNTIME_DATABASE_URL="postgresql://<runtime-role>:<password>@localhost:5432/naila_test?schema=public"
NAILA_TEST_DDL_DATABASE_URL="postgresql://<ddl-role>:<password>@localhost:5432/naila_test?schema=public"
```

Store the real values only in the ignored root `.env.local`. Do not commit, print or place them in `.env.example`.

Before destructive fixture cleanup, the harness must verify that both URLs target database `naila_test` and that the roles are the authorized test runtime/DDL roles. No replacement credentials are created by the test runner.

The current repository contains the runtime value in `.env.local`, but no authorized `NAILA_TEST_DDL_DATABASE_URL`; database regression and database-backed Playwright lifecycle tests therefore remain blocked.
