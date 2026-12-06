# Proposal: Backoffice Application Shell and Navigation

Implement the reusable organization-scoped Backoffice shell and minimal dashboard surface. Keep authentication, onboarding and organization selection outside the shell; expose only routes that currently exist and preserve backend authorization as the security boundary.

## Scope

- Nested organization-scoped App Router layout.
- Responsive collapsible sidebar, mobile drawer, topbar, breadcrumbs, organization switcher and account menu.
- Typed permission-aware navigation configuration with future routes disabled or hidden.
- Minimal organization dashboard using live organization data only.
- Backend-generated organization slugs and generated-client synchronization.

No schema changes, business modules, fabricated metrics or deferred application work.
