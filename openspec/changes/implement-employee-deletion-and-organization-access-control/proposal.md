# Employee deletion and organization access control

## Why

Employee Management has no deletion operation. Its deactivate action changes only the employee row, while access is controlled by an independent organization membership. Management navigation is visible to all members. These gaps make removal and role-specific navigation unclear.

## What changes

- Add organization-scoped logical employee deletion with invitation revocation, eligible membership access revocation, and audit history in one tenant-scoped transaction.
- Enforce current membership and effective organization permissions on every relevant API request; keep global identity and other memberships intact.
- Add a confirmed destructive action and permission-aware Backoffice navigation, using existing shared UI and organization-scoped queries.
- Update OpenAPI and generate the client after implementation.

## Scope and dependencies

This is an L change requiring owner approval of the permission matrix and deletion lifecycle before code or migration. It depends on Employee Management, Employee Invitation, Organization Onboarding, shared-schema RLS, Auth, and the App Shell. No new roles, infrastructure, authentication system, or leave implementation is proposed. Use only naila_db; no destructive integration tests on application data.
