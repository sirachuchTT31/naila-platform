# Authentication migration evidence

- Migration: `packages/database/migrations/0003_auth_session_idle.sql`
- Change: additive `auth_sessions.last_activity_at TIMESTAMPTZ` with safe backfill from `created_at`.
- Applied databases: `naila_db`, `naila_test`.
- Identity checks: administrative connection verified each target database before execution.
- Prisma: 6.19.0 schema validation, client generation and database typecheck passed.
- Regression evidence: database foundation suite passed; session idle and absolute-expiry HTTP tests passed.
- No credentials or raw token values are recorded here.
