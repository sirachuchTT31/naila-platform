---
name: naila-frontend
description: Apply NaiLa frontend standards when working on relevant changes.
---
# Workflow
1. Read relevant architecture/ADR and active approved spec.
2. App Router, feature boundaries, shared UI, generated client, accessibility and cache isolation.
3. Verify relevant acceptance criteria and report actual results.
4. Stop on unresolved decisions or deferred dependencies.

## Backoffice authentication validation

- Use `next/font/local` with repository-approved licensed font assets; do not add build-time Google Fonts dependencies.
- Use `@playwright/test` for browser journeys, screenshots and accessibility checks.
- Keep authentication E2E data isolated to `naila_test`; never use mock tokens or customer data.
