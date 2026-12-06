# Tasks

- [x] Complete read-only data inventory for the configured local target; `naila_poc` contains only preserved historical POC records and was not modified.
- [x] Review and approve the shared-schema Prisma model and global/tenant table classification.
- [x] Define and apply the additive Prisma migration for tenant-owned tables and same-organization constraints.
- [x] Define RLS functions, policies and transaction-local context; pool-safety behavior passed regression tests.
- [x] Define migration/runtime role ownership and least-privilege grants; runtime DDL denial passed.
- [x] Reconcile `implement-organization-onboarding` to synchronous Prisma transaction and `201 Created`.
- [x] Implement shared Prisma models and tenant context helpers.
- [x] Implement and pass migration/RLS tests against `naila_test`.
- [x] Verify authentication regression and organization membership behavior remain unchanged; API suite passed 20/20.
- [x] Retire unused dynamic adapter, registry, template and provisioning source exports after caller audit; historical migrations/tables remain preserved.
- [ ] Update active architecture standards and ADR reconciliation after owner approval.
- [ ] Run full workspace quality gates and archive only after Prisma client regeneration and remaining acceptance evidence.
