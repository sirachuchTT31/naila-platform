# Engineering foundation requirements

- Active TypeScript projects MUST use strict compiler settings.
- Formatting and linting MUST be shared and deterministic.
- Frontend, backend, and E2E test entry points MUST exist without implementing features.
- Import boundaries MUST prevent frontend-to-database access and package-to-app imports.
- CI MUST run affected typecheck, lint, test, and build gates plus Playwright and secret scanning.
- Environment validation MUST fail closed without exposing secret values.
- Deferred applications MUST remain placeholders.
