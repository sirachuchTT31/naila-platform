# Foundation requirements

## Workspace

- The repository MUST use pnpm workspaces for all `apps/*` and `packages/*` directories.
- The repository MUST expose Turborepo task orchestration for build, dev, lint, test, and typecheck.

## Scope preservation

- The active application set MUST remain LIFF, Backoffice, and API.
- Portal, Admin, and Worker MUST remain deferred placeholders.
- The foundation MUST NOT add business logic, infrastructure, schema, or external-account configuration.

## Governance

- OpenSpec MUST remain the canonical change specification.
- PStack MUST NOT be used until compatibility is validated.
