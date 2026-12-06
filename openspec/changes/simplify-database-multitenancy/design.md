# Design

## Current-state audit

- Prisma currently contains global identity, authentication, organization, membership and RBAC models.
- `tenant_registry`, `tenant_migrations`, `tenant_provisioning_logs` and `schema_versions` exist for the prior dynamic-prefix design.
- `packages/database/src/tenant.ts` validates and resolves physical prefixes.
- `packages/database/src/adapter.ts` performs dynamic raw-SQL access.
- `packages/database/src/provisioning.ts` contains incomplete POC behavior and creates `<prefix>_records`; it is not production provisioning.
- `packages/database/migrations/tenant-v1.sql` contains tenant-template DDL for departments, employees, invitations and audit logs.
- The read-only local inspection used `naila_poc` and found only `org_alpha_records`, `org_bravo_records` and `org_concurrent_d925f6c5_records`; no approved tenant-template tables were present. No data was modified.
- Existing authentication tables and behavior are preserved.

## Table classification

Global tables retained: `users`, `user_identities`, `user_credentials`, `auth_sessions`,
`auth_refresh_tokens`, `auth_verification_tokens`, `auth_security_events`, `organizations`,
`organization_memberships`, `roles`, `permissions`, `role_permissions`, `membership_roles`.

Tenant-owned shared-schema tables to model in Prisma: `departments`, `employees`,
`employee_invitations`, `audit_logs`, each with mandatory `organization_id`.

The dynamic-only tables `tenant_registry`, `tenant_migrations`, `tenant_provisioning_logs`,
`schema_versions` and physical prefix records are not needed for this architecture. They are
preserved during planning and require a reviewed compatibility/data migration before removal.

## Tenant integrity and RLS

- Every tenant-owned table has a non-null `organization_id`.
- Same-organization relationships use composite foreign keys such as
  `(department_id, organization_id)` and `(membership_id, organization_id)`.
- Organization-scoped unique constraints include `organization_id`.
- The API derives organization context from authenticated active membership; clients never provide a database role or bypass value.
- Each transaction sets a validated transaction-local setting, for example `app.current_organization_id`, using a parameterized PostgreSQL call.
- RLS policies use `current_setting('app.current_organization_id', true)` and fail closed when absent.
- Runtime queries remain tenant-scoped in application code; RLS is the database safety net, not a replacement for authorization.
- Connection pooling must use transaction-local context (`SET LOCAL`) so context cannot leak across requests.

## Privilege model

| Role | Privileges |
|---|---|
| Migration/DDL | schema and table migration privileges; no application runtime use |
| Runtime | DML on approved tables, RLS enforced, no `CREATE`, `ALTER`, `DROP`, role management or database creation |
| Owner/admin | local bootstrap only; not injected into API or worker runtime |

The runtime role must not own RLS-protected tables, be superuser, or have `BYPASSRLS`.

## Organization onboarding alignment

Organization creation becomes one Prisma transaction:

1. Validate verified user and normalized profile.
2. Create organization with server-generated ID and explicit defaults.
3. Create active owner membership and Owner role assignment.
4. Create required default organization settings when their schema is approved.
5. Commit and return `201 Created`.

No physical table creation, prefix allocation, registry row, asynchronous job or privileged
worker is involved. Listing and detail endpoints remain membership-authorized.

## Migration and preservation plan

1. Inventory row counts and constraints in `naila_db` and `naila_test` using read-only checks.
2. Add shared-schema tenant tables and constraints with additive versioned Prisma migrations.
3. Add RLS functions, policies and least-privilege grants through the migration credential.
4. Backfill only from verified existing tenant data after an owner-reviewed mapping; the current audit found no approved tenant-template data in `naila_poc`.
5. Validate authentication rows and organization memberships before any retirement step.
6. Keep dynamic registry/template code and migration history until all callers and data paths are removed and owner approves a later cleanup.

Never run `prisma migrate reset`, `DROP DATABASE` or destructive table removal in this change.

## Preserved, replaced and deferred components

Preserve authentication models, API contracts, environment configuration, logging, feedback,
membership authorization and Prisma client lifecycle. Replace dynamic tenant resolution and
tenant raw-SQL CRUD with conventional Prisma repositories plus transaction-scoped tenant context.
Retire dynamic provisioning and template execution only in a later approved implementation after
dependency and migration verification. Dedicated databases and hybrid placement remain future design.
