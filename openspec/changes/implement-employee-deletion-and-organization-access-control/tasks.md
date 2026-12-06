# Tasks

## Approval gate

- [x] Inspect current roles, membership checks, Employee lifecycle, invitation FKs, shell and organization creation.
- [x] Owner approved the permission matrix and deletion lifecycle, including additive `deleted_at` migration.

## Implementation after approval

- [x] Review naila_db identity, migration role, existing rows and constraints; apply only approved additive migration and regenerate Prisma Client. Evidence: naila_ddl, RLS/FORCE RLS, 0 rows before/after, Prisma Client 6.19.0 generated.
- [x] Implement DELETE service/controller/OpenAPI with transaction-local RLS, locking, protected-target checks, atomic invitation/membership/audit updates and stable errors.
- [x] Audit role-less membership counts: 0 total, 0 linked accepted; no backfill performed.
- [x] Assign Employee role atomically on new invitation acceptance and deny role-less organization access.
- [x] Exclude deleted employees from normal reads, assignments and mutations; organization services check current membership. Database-backed stale-session verification remains pending.
- [x] Implement shared-dialog deletion UI, role-aware navigation/actions, organization switch cache handling and feedback.
- [x] Export OpenAPI, regenerate Orval client and verify deterministic generation over 46 files. Git-baseline drift check awaits an authorized commit.

## Acceptance evidence required

- [x] Unit/Mock tests for independent organization role summaries, creation by verified user, management denial, eligible deletion, protected/self deletion, deleted-record rejection, invitation revocation, transaction failure logging and Employee role assignment. API suite: 58 tests across 11 non-database files passed.
- [ ] Database-backed cross-tenant, historical retention, concurrent/repeated deletion, stale membership and switching E2E tests are deferred; only naila_db is authorized and destructive tests on it are prohibited.
- [x] Authentication and invitation Mock regression; API and Backoffice unit tests, lint, typecheck and builds passed. Backoffice: 12 tests across 4 files.
- [ ] Browser UAT on actual routes where available; document any database-backed scenarios deferred under the single-database non-destructive policy.
- [x] OpenSpec strict validation passed.
- [x] Scoped Git diff whitespace check and affected API Prettier check passed.
- [x] Production API startup, GET /health = 200 and unauthenticated DELETE = 401 verified without modifying application data.
- [ ] `api-client:check` against Git baseline is pending: regenerated contract and client are deterministic but remain uncommitted by instruction.
- [ ] Final owner review before commit/archive/push; generated Git baseline remains uncommitted.
