# Application Architecture v1.0 — consolidated decision record

Source: conversation review/available decision summaries; not a verbatim original architecture file. See SOURCE_REGISTER.md.

- **ADR-001** — Four independently deployable Next.js frontends: LIFF, Backoffice, Portal, Admin

- **ADR-002** — Central backend API

- **ADR-003** — Modular monolith

- **ADR-004** — Next.js frontend

- **ADR-005** — NestJS backend

- **ADR-006** — PostgreSQL central database

- **ADR-007** — Turborepo + pnpm monorepo

- **ADR-008** — Dedicated background worker; implementation deferred

## Implementation guidance
Active apps: apps/liff, apps/backoffice, apps/api. Portal repository-only; admin later; worker deferred. Shared packages: ui, design-tokens, api-client, contracts, database, validation, config, utils, typescript-config. No frontend DB access. Independent deployment is a design goal, not provisioned infrastructure.
