# backoffice instructions

Read frontend/auth ADRs and `docs/design/authentication-layout.md`. Use the Soft Slate Minimal tokens and `packages/ui` primitives; do not duplicate component CSS. Gmail + local password, tenant-scoped cache, generated API client, shared UI; HR/IT permissions enforced by API.

Use local licensed Inter and Noto Sans Thai assets through `next/font/local`. Run the Backoffice Playwright suite for visual, keyboard and accessibility acceptance; use only isolated `naila_test` data for API journeys.
Backoffice must never send email or receive SMTP credentials. Email verification and invitation actions call NestJS APIs only.
