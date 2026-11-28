# Design: setup-engineering-foundation

- Root configs define shared defaults; packages may extend them without copying rules.
- ESLint owns import-boundary enforcement; TypeScript owns strict typing.
- Vitest and Playwright provide test entry points without product journeys.
- Turborepo CI runs affected tasks and preserves cacheable task outputs.
- GitHub Actions performs install, affected quality gates, E2E, and secret scanning.
- Environment rules document fail-closed validation without adding credentials.
