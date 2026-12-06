# DB-ADR-017 — Shared database and shared schema multitenancy

Status: Approved

## Decision

NaiLa uses one PostgreSQL shared database and shared schema for current multitenant
development. Tenant-owned records include `organization_id`, use tenant-aware constraints,
and are represented by native Prisma models. PostgreSQL RLS provides database-enforced
isolation, with authenticated membership authorization remaining mandatory.

The runtime role cannot own protected tables, bypass RLS or execute DDL. Migration credentials
are separate and never loaded into normal API or frontend runtime.

Dynamic physical prefixes, per-tenant DDL, provisioning workers and tenant migration fan-out
are superseded for the current architecture but remain historical evidence until a reviewed
non-destructive migration and caller audit permit cleanup.

Dedicated tenant databases and hybrid placement are future options only.

## Migration safety

No database reset, destructive schema change, data deletion or unrelated-database access is
permitted as part of the design phase. Existing authentication and organization data must be
inventoried and preserved.
