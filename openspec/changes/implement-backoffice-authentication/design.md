# Design

- Next.js App Router with route pages kept thin.
- `src/features/auth` owns forms, API calls and session behavior.
- `@naila/ui` owns AuthLayout, fields, inputs, buttons and password controls.
- Soft Slate Minimal tokens: 46:54 desktop split at 1024px; single-column mobile layout; 400px form maximum.
- Inter and Noto Sans Thai load through `next/font/local` from npm-managed SIL OFL assets.
- Access tokens remain in memory; refresh tokens remain HttpOnly cookies; CSRF uses the readable CSRF cookie/header pair.
- Browser tests use Playwright and isolated local API/database fixtures only.
