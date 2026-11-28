# Backend Architecture v1.0 — consolidated decision record

Source: conversation review/available decision summaries; not a verbatim original architecture file. See SOURCE_REGISTER.md.

- **BE-ADR-001** — Pragmatic Clean Architecture

- **BE-ADR-002** — 16 domain modules

- **BE-ADR-003** — Dependency rules and public module contracts

- **BE-ADR-004** — REST + OpenAPI

- **BE-ADR-005** — API response and error standards

- **BE-ADR-006** — PostgreSQL; revised by DB-ADR-016 to dynamic tenant tables + global tables

- **BE-ADR-007** — Prisma with tenant repository abstraction; dynamic SQL POC required

- **BE-ADR-008** — DEFERRED: pg-boss / queue selection

- **BE-ADR-009** — DEFERRED: transactional outbox

- **BE-ADR-010** — Engineering standards and tests

## Implementation guidance
Modules: Identity & Auth, Organization, Access Control, Employee, Working Schedule, Leave Policy, Leave Request, Leave Balance, Approval, LINE Integration, Notification, File Management, Subscription, Reporting, Platform Administration, Audit. Presentation → Application → Domain; infrastructure implements ports. No cross-module repository access or circular dependencies. Domain independent of NestJS/ORM. REST /api/v1 with stable error codes, requestId, data/meta envelope; webhook routes separate. Use explicit approve/reject/cancel actions. Validate DTOs, structured logs, global exception filter, env validation. Atomic leave/balance/audit transaction; external notification after commit. No outbox yet. Subscription and reporting scope follow roadmap.
