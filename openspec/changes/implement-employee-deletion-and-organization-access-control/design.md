# Design and decisions for review

## Current implementation

- `organization.service.ts` creates an organization for an authenticated verified user and assigns a new Owner membership. Existing memberships are independent.
- `employee.service.ts` checks active membership on list/detail and checks `owner` or `hr_admin` on create/update. Deactivation only updates Employee.status and audit; it does not revoke access. No DELETE route exists.
- Invitation acceptance creates an active membership but does not assign an `employee` role. The seed creates `owner`, `hr_admin`, `manager`, and `employee`; there is no seeded `approver` or `platform_admin` role and no populated role-permission mapping in the seed.
- The shell shows Employees and Departments to every member. Switching organizations removes only `organization` query keys; employee/department keys are separately scoped by organization ID but remain cached. Direct API management is checked server-side.
- The database constrains Employee.status to active/inactive/terminated. EmployeeInvitation references Employee with ON DELETE CASCADE. Logical deletion needs an additive field; physical deletion would destroy invitation history.

## Proposed lifecycle

Add nullable `employees.deleted_at timestamptz` through an additive, reviewed migration and Prisma field. Keep existing status meaning and employee-code uniqueness. Normal list, selection, detail and mutation paths exclude deleted employees; historical/audit references retain their ID. Do not reuse deleted employee codes without a later policy decision. A deleted employee is not reactivated by the existing status PATCH.

In one tenant-scoped transaction, lock the employee and linked membership; re-check actor membership/role and target state; reject self, Owner, `hr_admin`, and any target with additional independent role grants; revoke pending invitations by exact employee/organization predicates; delete only matching registry mappings; mark employee deleted; set the eligible linked membership to `revoked`; append an audit event. Retain User, identities, credentials, sessions, other organization memberships and historical invitations. Existing JWTs remain valid globally, while every organization-scoped request must re-check current membership. Concurrent/repeated deletion must return a stable safe outcome and cannot consume or recreate invitation routing.

Proposed response: `DELETE /api/v1/organizations/:organizationId/employees/:employeeId` returns 204 on successful first deletion. 404 for absent/cross-tenant/already-deleted; 403 for missing management permission; 409 with stable codes for protected/self deletion or unresolved responsibilities. Apply the existing error envelope and request ID on failures. Do not expose whether a cross-tenant employee exists.

## Proposed permissions

| Action | Active employee membership | hr_admin | Owner | manager/approver | Platform admin |
| --- | --- | --- | --- | --- | --- |
| Create organization | Yes, if verified | Yes | Yes | Yes, if verified | Same verified-user rule |
| View own organization | Yes | Yes | Yes | Yes | No bypass via platform role |
| Manage employees/departments | No | Yes | Yes | No, unless separately approved | No implicit organization access |
| Delete eligible employee | No | Yes | Yes | No | No implicit organization access |
| Remove Owner/Admin or self | No | No | No via Employee DELETE | No | No via Employee DELETE |

The existing role keys remain unchanged. `manager` is not treated as HR admin. Approver and platform administration are conceptual in current product docs, not seeded effective organization grants; this change does not invent them. Authorization must be derived from active membership in the URL organization on each request. A role-less invited member needs an explicit decision: keep the current read-only baseline or assign the existing `employee` role at invitation acceptance in the separate invitation change. No frontend visibility rule grants access.

## UI and cache

Use the existing employee row actions, shared confirmation dialog, destructive button styling and feedback system. Confirm with employee name/code and explain organization-local access removal. Disable duplicate submit. On success invalidate organization-scoped employee and organization summaries; when switching, remove protected data from the previous organization and load effective permissions for the selected one. Hide management actions from users without effective permission; direct URL access must still be rejected by NestJS.

The implementation adds `roleKeys` to organization summaries. These keys describe only the active membership for that organization. The Backoffice uses them for navigation; Employee and Department services still enforce their own current-membership checks. Employee users land on the existing organization dashboard and retain access to the organization switcher and create action.

Invitation acceptance reuses an existing active membership through its organization/user uniqueness key, preserving any legitimate roles. It adds the seeded `employee` role idempotently in the same tenant transaction. A suspended or revoked membership is rejected, never reactivated. The employee row lock serializes acceptance, issuance and deletion for the same employee.

## Data and security review

No active leave/approval tables are present in the current Prisma schema. If such records are added before implementation, resolve their pending ownership before deletion. Keep RLS/FORCE RLS and composite tenant constraints. Migration 0013 adds `deleted_at` without a new index or destructive DDL. Existing permission seed lacks role-permission links, so use current role-key behavior until a reviewed permission model change.

Migration 0013 was applied to naila_db after confirming the `naila_ddl` role owned `employees`, RLS and FORCE RLS were enabled, and the table had 0 rows; the after count remained 0. The role-less membership audit found 0 records and 0 accepted-invitation candidates, so no backfill was performed. The runtime-role read-only check confirmed active Employee and Invitation RLS, no schema CREATE or Employee TRUNCATE, and the expected `deleted_at` column. Integration and concurrency tests that would mutate the sole application database remain unexecuted under the single-database policy.

## Approved owner decisions

1. Add nullable `deleted_at timestamptz`; keep status separate, reserve employee codes and return 204 on successful deletion.
2. Revoke linked membership only when its effective roles contain `employee` alone. Reject self and any privileged or independently authorized target.
3. Assign the seeded `employee` role atomically on invitation acceptance; deny organization access to role-less memberships. Any backfill requires an accepted invitation and same-organization employee link, never email matching alone.
4. `hr_admin` is Organization Admin. `manager` and Approver do not imply administration. Platform Admin remains outside organization membership authorization.
