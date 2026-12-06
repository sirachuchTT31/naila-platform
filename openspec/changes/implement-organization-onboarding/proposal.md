# Change: Implement Organization Onboarding

## Objective

Implement the first organization-scoped vertical slice for an authenticated, verified NaiLa user without organization membership.

## Prerequisite status

Implementation is blocked until the following active acceptance criteria are closed: remaining environment cleanup approval, global feedback acceptance and screenshots, Backoffice recovery/refresh/expiry E2E, and complete authentication logging controlled-failure coverage. These are not marked complete by this change.

## Scope

- Create and validate a minimal organization profile.
- Assign the creator an active Organization Owner membership and standard owner role.
- Create the organization, owner membership and role assignment in one standard Prisma transaction.
- List and select authorized organizations with server-side membership checks.
- Add minimal Backoffice onboarding, selector and organization-aware landing states.
- Add membership authorization, tenant isolation, rollback, authorization, feedback and logging tests.

## Out of scope

Employees, departments, schedules, leave policy/request/approval, LINE, billing, platform administration, provisioning workers, queues and outbox infrastructure.
