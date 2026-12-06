# Tasks

- [ ] Close and evidence all prerequisite blockers before implementation.
- [x] Reconcile organization and membership schemas with DB-ADR-017; dynamic registry/provisioning is no longer used for onboarding.
- [x] Define validated DTOs, stable error codes, duplicate-slug policy and OpenAPI contracts.
- [x] Implement the NestJS Organization module with authenticated membership authorization and Prisma transaction boundaries.
- [x] Implement organization creation as one standard Prisma transaction; no prefix allocation or provisioning worker.
- [x] Add owner membership and standard owner-role assignment without creating an employee record.
- [x] Add list/read organization endpoints with membership checks; select endpoint remains unnecessary under URL-based context.
- [x] Implement Backoffice organization creation, selection and protected dashboard routes with shared feedback states.
- [x] Add organization integration coverage for creation, owner assignment, listing, detail authorization and duplicate slug handling.
- [x] Add structured organization creation events following LOG-STD-001 without sensitive fields.
- [x] Run API/database/frontend quality gates and export/synchronize the OpenAPI client; final drift check remains baseline-dependent.
- [ ] Update architecture evidence and archive only after owner acceptance.
