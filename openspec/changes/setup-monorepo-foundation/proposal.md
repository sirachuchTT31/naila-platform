# Proposal: setup-monorepo-foundation

## Status

Approved for implementation; M-level change.

## Scope

Establish the npm Workspaces/Turborepo repository foundation, concise hierarchical agent boundaries, and canonical OpenSpec change records.

## Constraints

- Active applications are `apps/liff`, `apps/backoffice`, and `apps/api`.
- `apps/portal`, `apps/admin`, and `apps/worker` remain deferred placeholders.
- No application behavior, infrastructure, database, public API, or business-rule changes.
- OpenSpec is canonical. PStack is conditional on compatibility validation.
