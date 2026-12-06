# Design

The shell uses Soft Slate Minimal tokens and existing UI primitives. Organization context is the URL segment `/organizations/[organizationId]`; every organization query remains membership-authorized by the API. Switching clears organization-scoped React Query caches before navigation.

The active route tree is:

```text
src/app/(app)/organizations/[organizationId]/layout.tsx
src/app/(app)/organizations/[organizationId]/page.tsx
src/features/shell/
```

Only Dashboard is enabled initially. Employees, departments, schedules, holidays, leave, LINE, roles and settings remain visibly unavailable until implemented.
