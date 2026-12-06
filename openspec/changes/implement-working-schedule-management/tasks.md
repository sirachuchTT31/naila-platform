# Tasks

- [x] Approve logical schedule/version separation, effective-date semantics and historical immutability rule.
- [ ] Approve physical schema, GiST/exclusion constraint strategy and required PostgreSQL extension policy.
- [ ] Add additive Prisma schema and migration after approval; verify identity, privileges and row preservation first.
- [ ] Add shared-schema constraints, indexes and RLS policies for schedule tables.
- [ ] Implement NestJS WorkingSchedule module, DTOs, OpenAPI and authorization.
- [ ] Implement schedule CRUD, default management, activation/deactivation and atomic audit events.
- [ ] Implement employee schedule assignment with overlap and cross-organization validation.
- [ ] Add backend integration, tenant-isolation, concurrency, rollback and net-minute tests.
- [ ] Export OpenAPI and regenerate the typed client; verify deterministic drift.
- [ ] Implement the Backoffice management page using the shared page/layout and feedback standards.
- [ ] Add responsive and accessibility/browser acceptance evidence.
- [ ] Run affected API/Backoffice tests, typecheck, lint, build and OpenSpec strict validation.
- [ ] Preserve unresolved SMTP and Employee Invitation acceptance tasks; do not archive them here.
