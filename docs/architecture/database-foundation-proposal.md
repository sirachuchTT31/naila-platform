# Database foundation physical schema proposal

## Review gate

Schema proposal only. No `naila_db`/`naila_test` database, role, migration or seed has been created. `naila_poc` and unrelated databases remain preserved.

## Global tables

All global tables use UUID primary keys unless noted. `created_at` defaults to `now()`; mutable records also have `updated_at`. Status values are constrained to the listed lifecycle values.

| Table | Columns and nullability | Keys, FKs and constraints | Indexes/status |
|---|---|---|---|
| `organizations` | `id uuid`; `slug varchar(64)`; `name varchar(160)`; `status varchar(20)`; timestamps | PK `id`; unique `slug`; status `active/inactive/provisioning` | unique slug |
| `tenant_registry` | `id uuid`; `organization_id uuid`; `table_prefix varchar(32)`; `status varchar(20)`; timestamps | PK `id`; FK organization `RESTRICT`; unique organization/prefix; status `provisioning/active/failed/suspended` | organization, status |
| `schema_versions` | `key varchar(80)`; `version int`; `description varchar(255)`; timestamps | PK `key`; version `>=0` | none |
| `tenant_migrations` | `tenant_id uuid`; `version int`; `status varchar(20)`; nullable `applied_at`, `error_message`; | composite PK tenant/version; FK registry `CASCADE`; status `pending/running/applied/failed` | tenant/status |
| `tenant_provisioning_logs` | `id uuid`; nullable `tenant_id uuid`; `organization_id uuid`; `attempt int`; `status varchar(20)`; nullable error; `created_at` | PK `id`; FKs tenant `SET NULL`, organization `CASCADE`; unique organization/attempt; attempt `>0`; status `started/succeeded/failed` | organization/time |
| `users` | `id uuid`; `status varchar(20)`; timestamps | PK `id`; status `active/disabled/pending` | status |
| `user_identities` | `id uuid`; `user_id uuid`; provider/subject; `verified_at`; `created_at` | PK; FK user `CASCADE`; unique provider/subject | user |
| `user_credentials` | `id uuid`; `user_id uuid`; `password_hash varchar(255)`; `status`; `changed_at` | PK; FK user `CASCADE`; unique user; status `active/revoked` | status |
| `auth_sessions` | `id uuid`; `user_id uuid`; `token_hash varchar(128)`; `status`; `expires_at`; nullable `revoked_at`; `created_at` | PK; FK user `CASCADE`; unique token; status `active/revoked/expired` | user/status/expiry |
| `auth_refresh_tokens` | `id uuid`; `session_id uuid`; `token_hash`; `family_id uuid`; `status`; `expires_at`; nullable used/revoked times; `created_at` | PK; FK session `CASCADE`; unique token; status `active/used/revoked/expired` | session/status, family/status |
| `auth_verification_tokens` | `id uuid`; nullable `user_id uuid`; `token_hash`; `purpose`; `expires_at`; nullable `consumed_at`; `created_at` | PK; FK user `CASCADE`; unique token; purpose `email_verification/password_reset` | user/purpose/expiry |
| `auth_security_events` | `id uuid`; nullable user; event type/outcome; nullable IP hash/user-agent/JSON metadata; `created_at` | PK; FK user `SET NULL`; outcome `success/failure/blocked` | user/time, event/time |
| `roles` | `id uuid`; `key varchar(64)`; description; `system boolean` | PK; unique key | none |
| `permissions` | `id uuid`; `key varchar(100)`; description | PK; unique key | none |
| `role_permissions` | `role_id uuid`; `permission_id uuid` | composite PK; FKs `CASCADE` | none |
| `organization_memberships` | `id uuid`; `organization_id uuid`; `user_id uuid`; `status`; `created_at` | PK; FKs organization/user `CASCADE`; unique organization/user; unique id/organization for tenant composite FK; status `invited/active/suspended/revoked` | user/status |
| `membership_roles` | `membership_id uuid`; `role_id uuid` | composite PK; FKs `CASCADE` | none |
| `employee_invitations` | `id uuid`; `organization_id uuid`; nullable invited user; `token_hash`; `expires_at`; nullable accepted; `created_at` | PK; FKs organization `CASCADE`, user `SET NULL`; unique token; expiry after creation; lookup by token hash | organization/expiry |

Authentication/provisioning audit events are global and are not tenant business audit logs.

## Tenant table templates

These tables are created per registry-issued prefix, never as global business tables:

| Template | Columns and constraints |
|---|---|
| `<prefix>_departments` | `id uuid PK`; `organization_id uuid NOT NULL`; `name varchar(160) NOT NULL`; `status varchar(20) DEFAULT active`; timestamps; unique `(organization_id,name)`; check status `active/inactive`; index `(organization_id,status)` |
| `<prefix>_employees` | `id uuid PK`; `organization_id uuid NOT NULL`; nullable `department_id uuid`; nullable `membership_id uuid`; `employee_code varchar(64) NOT NULL`; `display_name varchar(160) NOT NULL`; `status varchar(20) DEFAULT active`; timestamps; unique `(organization_id,employee_code)`; check status `active/inactive/terminated`; FK department same tenant `SET NULL`; composite FK `(membership_id,organization_id)` → global membership `(id,organization_id)` `SET NULL`; indexes organization/status and membership |
| `<prefix>_employee_invitations` | `id uuid PK`; `organization_id uuid NOT NULL`; `token_hash varchar(128) UNIQUE NOT NULL`; `employee_id uuid`; `expires_at timestamptz NOT NULL`; nullable accepted; `created_at`; FK employee same tenant `CASCADE`; check expiry after creation; index `(organization_id,expires_at)` |
| `<prefix>_audit_logs` | `id uuid PK`; `organization_id uuid NOT NULL`; nullable `membership_id uuid`; `action varchar(120) NOT NULL`; `subject_type varchar(80) NOT NULL`; nullable subject ID/JSON metadata; `created_at`; composite FK membership/organization; index `(organization_id,created_at)` and membership/time |

`prefix_records` is retained only in the isolated POC schema and is not part of this production foundation.

## Routing and invitations

The server derives organization context from authenticated, authorized membership. It queries `tenant_registry` by organization ID, validates the registry-issued prefix, and passes only that context to the adapter. Clients cannot submit prefixes or physical table names. Invitation lookup uses a hash of the presented opaque token plus organization context; raw tokens are never stored. Cross-organization membership references fail through the composite foreign key.

## ERD

```text
organizations 1──1 tenant_registry ──< tenant_migrations
organizations 1──< tenant_provisioning_logs
organizations 1──< organization_memberships >──1 users
users 1──< user_identities, user_credentials, auth_sessions
auth_sessions 1──< auth_refresh_tokens
users 1──< auth_verification_tokens, auth_security_events
organization_memberships >──< roles >──< permissions
organizations 1──< employee_invitations
organizations 1──< <prefix>_departments
<prefix>_departments 1──< <prefix>_employees >── nullable membership_id ── organization_memberships
<prefix>_employees 1──< <prefix>_employee_invitations
<prefix>_audit_logs separate from global auth/provisioning events
```

## Privilege model

- Administrative bootstrap: temporary owner/admin credential only for database/role creation and migration control; never loaded by applications.
- DDL role: connect to target databases, use migration/provisioning schema privileges, create/alter tenant templates, grant required runtime DML; no normal application use.
- Runtime role: connect, use public schema, CRUD only on approved global runtime tables and provisioned tenant tables; no `CREATE`, `ALTER`, `DROP`, role management, database creation, or migration control.
- Database grants do not provide per-tenant isolation for a shared runtime role; the server-side trusted adapter remains mandatory. RLS/per-tenant roles require later architecture review.

## Migration plan

1. Owner approves this physical schema.
2. Create `naila_db`, `naila_test`, runtime/DDL roles without touching existing databases.
3. Apply global Prisma migration and idempotent role/permission seeds.
4. Provision each tenant registry row and run versioned template migrations with the DDL role.
5. Record `tenant_migrations` and `tenant_provisioning_logs`; `schema_versions` is the global migration catalog, not per-tenant state.
6. Grant runtime DML only after templates succeed.
7. Run isolation, injection, transaction, migration, provisioning and permission regressions against `naila_test`.
