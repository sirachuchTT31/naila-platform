# Proposal: setup-engineering-foundation

## Status

Approved for implementation; M-level change.

## Scope

Provide shared strict TypeScript, formatting/linting, test, E2E, boundary, CI, Git, secret-scanning, and environment-validation foundations for active applications and shared packages.

## Constraints

- Active scope only: LIFF, Backoffice, API, and shared packages.
- Deferred Portal, Admin, and Worker remain placeholders.
- No business features, schemas, UI designs, infrastructure, or production secrets.
- Reuse existing npm Workspaces/Turborepo and governance configuration.
