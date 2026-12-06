# POC evidence: dynamic tenant database

Date: 2026-11-28

Validated against PostgreSQL 17.12 in the isolated `naila_poc` database using Prisma 6.19.0 and `@prisma/client` 6.19.0.

Affected decisions: DB-ADR-002, DB-ADR-011, DB-ADR-014, DB-ADR-015, DB-ADR-016, and BE-ADR-007.

Evidence: global Prisma registry CRUD, dynamic CRUD for two tenants, trusted registry resolution, strict identifier rejection, idempotent provisioning, concurrent provisioning convergence, transaction rollback, version-1 tenant migration, cross-tenant adapter rejection, and runtime DDL denial all passed in `packages/database/poc/run.ts`. The approved foundation then applied global migration v1 and idempotent role/permission seeds to `naila_db` and `naila_test`; the `naila_test` integration suite additionally passed tenant template provisioning/repeatability, same-organization composite-FK rejection, invitation token-hash routing, seeded role/permission checks, rollback, identifier safety, and runtime DDL denial.

Limitation: tenant table DML grants are held by one shared runtime role, so database permissions alone do not express per-tenant isolation. Isolation currently depends on the trusted server-side resolver/adapter. Production design must review whether stronger per-tenant roles, PostgreSQL RLS, or another database-level control is required.

Limitation remains: a shared runtime role does not provide database-enforced per-tenant isolation. The centralized trusted adapter and authenticated server-side membership boundary are mandatory. RLS/per-tenant database roles remain future architecture work.

Deferred scope remains unchanged: LINE business integration, authentication flows, leave/business modules, worker, scheduler, queue, transactional outbox, infrastructure, and unrelated production features were not implemented.
