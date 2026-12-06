# Backend Architecture v1.0 — consolidated decision record

Source: conversation review/available decision summaries; not a verbatim original architecture file. See SOURCE_REGISTER.md.

- **BE-ADR-001** — Pragmatic Clean Architecture

- **BE-ADR-002** — 16 domain modules

- **BE-ADR-003** — Dependency rules and public module contracts

- **BE-ADR-004** — REST + OpenAPI

- **BE-ADR-005** — API response and error standards

- **BE-ADR-006** — PostgreSQL; active tenant storage follows DB-ADR-017 shared database + shared schema

- **BE-ADR-007** — Prisma with tenant-scoped operations and RLS; dynamic SQL POC retained as historical evidence

- **BE-ADR-008** — DEFERRED: pg-boss / queue selection

- **BE-ADR-009** — DEFERRED: transactional outbox

- **BE-ADR-010** — Engineering standards and tests

- **BE-ADR-012** — Centralized SMTP email module; Gmail SMTP is the current provider and provider replacement remains behind an interface

## Implementation guidance
Modules: Identity & Auth, Organization, Access Control, Employee, Working Schedule, Leave Policy, Leave Request, Leave Balance, Approval, LINE Integration, Notification, File Management, Subscription, Reporting, Platform Administration, Audit and Email infrastructure. Presentation → Application → Domain; infrastructure implements ports. No cross-module repository access or circular dependencies. Domain independent of NestJS/ORM. REST /api/v1 with stable error codes, requestId, data/meta envelope; webhook routes separate. Use explicit approve/reject/cancel actions. Validate DTOs, structured logs, global exception filter, env validation. Atomic leave/balance/audit transaction; external notification after commit. No outbox yet. Subscription and reporting scope follow roadmap.

## Email module boundary

The planned NestJS Email module owns delivery for authentication and employee-invitation messages. It exposes a provider interface, a shared service, centralized templates and sanitized delivery errors. The approved Phase 1 provider direction is SMTP via Gmail on port 587 with STARTTLS; automated tests will use a mock provider and never send real mail. Auth and Employee Invitation depend on the Email service contract, not Nodemailer or SMTP details.

```mermaid
flowchart LR
  Auth[Auth module] --> Email[Email service]
  Invitation[Employee Invitation module] --> Email
  Email --> Contract[Email provider interface]
  Contract --> SMTP[SMTP provider: Gmail STARTTLS]
  Contract --> Mock[Mock provider: tests]
  Email --> Logs[Sanitized structured logs]
```
