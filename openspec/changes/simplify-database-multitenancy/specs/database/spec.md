# Shared Schema Multitenancy

## ADDED Requirements

### Requirement: Tenant-owned shared-schema models

Tenant-owned records SHALL be represented by conventional Prisma models with mandatory
`organization_id`, tenant-aware constraints and membership-derived authorization.

### Requirement: Database-enforced tenant isolation

Tenant-owned tables SHALL use PostgreSQL RLS with a transaction-local organization context.

#### Scenario: Missing tenant context

- **WHEN** a runtime transaction accesses a tenant-owned table without a valid context
- **THEN** RLS denies the operation

#### Scenario: Cross-tenant context

- **WHEN** a user with membership in organization A requests organization B data
- **THEN** server authorization and RLS reject the operation

### Requirement: Runtime privilege separation

The runtime role SHALL not own RLS-protected tables, bypass RLS or execute DDL.

### Requirement: Authentication preservation

Authentication tables, session behavior, refresh rotation, security events and existing API
contracts SHALL remain behaviorally compatible.

### Requirement: Safe migration

Migration planning SHALL preserve existing authentication and organization data and SHALL NOT
reset databases or execute destructive changes without explicit owner authorization.
