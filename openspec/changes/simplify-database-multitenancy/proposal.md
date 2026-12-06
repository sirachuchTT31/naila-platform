# Change: Simplify Database Multitenancy

## Objective

Replace the unimplemented Dynamic Tenant Table Prefix production direction with a
PostgreSQL shared-database/shared-schema model using native Prisma models, explicit
`organization_id` ownership and PostgreSQL Row-Level Security (RLS).

This is a design and migration-planning change only. It does not execute migrations,
change application code, delete POC data or implement dedicated tenant databases.

## Scope

- Audit the current Prisma schema, migrations, dynamic adapter and provisioning code.
- Define the shared-schema Prisma model classification and tenant-aware constraints.
- Define transaction-scoped tenant context and RLS policies.
- Define runtime/migration privilege separation.
- Plan a non-destructive migration for `naila_db` and `naila_test`.
- Reconcile `implement-organization-onboarding` to synchronous `201 Created` organization creation.
- Identify obsolete dynamic provisioning components for later removal after dependency verification.

## Out of scope

Dedicated tenant databases, sharding, partitioning, database routing, provisioning workers,
job queues, business features, authentication redesign and destructive data operations.
