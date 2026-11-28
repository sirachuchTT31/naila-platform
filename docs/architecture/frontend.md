# Frontend Architecture v1.0 — consolidated decision record

Source: conversation review/available decision summaries; not a verbatim original architecture file. See SOURCE_REGISTER.md.

- **FE-ADR-001** — Next.js App Router; server/client components as appropriate

- **FE-ADR-002** — Feature-based architecture

- **FE-ADR-003** — Shared packages

- **FE-ADR-004** — Tailwind CSS + shadcn/ui + Lucide

- **FE-ADR-005** — Tokens → primitives → composites → feature components

- **FE-ADR-006** — TanStack Query + Zustand only when needed + React state

- **FE-ADR-007** — React Hook Form + Zod

- **FE-ADR-008** — Orval + Fetch + generated OpenAPI client

- **FE-ADR-009** — Separate session contexts; backend authorization

- **FE-ADR-010** — Feature boundaries and package restrictions

- **FE-ADR-011** — TanStack Table, Recharts, date-fns, next-intl, Sonner as needed

- **FE-ADR-012** — Testing, accessibility, code quality and DoD

## Implementation guidance
App Router composes features; feature public exports only; no app-to-app imports. LIFF mobile-first, Backoffice desktop-first responsive. Shared UI has no business rules. Generate API client from backend OpenAPI; never hand-edit generated files. Cache by tenant/user and clear on switch/logout. No automatic retry of non-idempotent mutations. React Hook Form/Zod for input; backend owns business validation. Thai-first; WCAG 2.2 AA target. Design tokens and visual brand require separate review.
