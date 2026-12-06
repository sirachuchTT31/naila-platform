# Repository Architecture v1.0 — consolidated decision record

Source: conversation review/available decision summaries; not a verbatim original architecture file. See SOURCE_REGISTER.md.

- **REPO-ADR-001** — Single monorepo

- **REPO-ADR-002** — historical Turborepo + pnpm decision; the active repository uses npm Workspaces.

- **REPO-ADR-003** — Repository knowledge source of truth

- **REPO-ADR-004** — Hierarchical concise AGENTS.md

- **REPO-ADR-005** — Six initial domain skills; progressive loading

- **REPO-ADR-006** — Adaptive OpenSpec S/M/L workflow

- **REPO-ADR-007** — PStack conditional on compatibility; no duplicated specs

- **REPO-ADR-008** — Single agent + role-based workflow

- **REPO-ADR-009** — Approve spec before implementation; review before merge

- **REPO-ADR-010** — OpenSpec tasks + Notion MCP lifecycle sync

- **REPO-ADR-011** — Compact session report and checkpoint

- **REPO-ADR-012** — Lightweight GitHub Flow + Conventional Commits

- **REPO-ADR-013** — Affected tests then required CI and critical validation

- **REPO-ADR-014** — Autonomy boundaries and human approval

- **REPO-ADR-015** — Progressive context and token efficiency

- **REPO-ADR-016** — Knowledge → repository → agent → engineering → UI → POC → core

## Implementation guidance
Root instructions concise, scoped instructions per app/package. Six skills: backend, frontend, database, security, line, quality. S: minor non-behavior changes; M: standard feature with approved OpenSpec; L: security/data/architecture critical with full relevant validation and independent review. Notion status only; OpenSpec tasks canonical. No duplicate PStack artifacts. No unapproved merge/deploy/destructive operation. See standards/token-efficiency.md.
