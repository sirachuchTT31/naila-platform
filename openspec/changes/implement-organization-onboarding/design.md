# Design

## User journey

1. User completes email verification and logs in.
2. If no active membership exists, Backoffice shows organization onboarding.
3. User submits organization name, slug and timezone (default `Asia/Bangkok`).
4. API validates input and creates the organization, owner membership and Owner role assignment in one standard Prisma transaction.
5. Required default organization settings are initialized in the same transaction once their schema is approved.
6. The transaction commits and the API returns `201 Created`; no physical tenant provisioning is required.
7. Backoffice lists authorized organizations and routes to the protected organization landing page using URL organization context.

## Minimum organization profile

- `name`: required, trimmed, 1–160 characters.
- `slug`: required, normalized lower-case slug, 3–64 characters, globally unique; never used as a physical table identifier.
- `timezone`: required IANA timezone, default `Asia/Bangkok`.

No employee record is created automatically.

## API contract

- `POST /api/v1/organizations` — create/provision organization; authenticated and email-verified user only.
- `GET /api/v1/organizations` — list active memberships for the current user.
- `GET /api/v1/organizations/:organizationId` — read an authorized organization summary.
- `POST /api/v1/organizations/:organizationId/select` — establish the selected organization context after membership authorization.

Responses use the existing `data`/`meta`/`error` envelope and request ID. Physical prefixes are never accepted or returned as client input.

## Creation sequence

```text
authenticated verified user
        |
validate profile + authenticated membership context
        |
single Prisma transaction: organization + owner membership + Owner role + defaults
        |
commit and return 201 Created
        |
Backoffice selects organization and clears scoped caches
```

Transaction failure rolls back organization, membership, role assignment and defaults together.
Concurrent requests serialize through unique organization slug constraints and transaction
conflict handling. There is no asynchronous provisioning job, DDL credential or physical prefix.

## Authorization matrix

| Operation | Authenticated | Verified | Active membership | Owner role |
|---|---:|---:|---:|---:|
| Create organization | yes | yes | no | no |
| List organizations | yes | no | own memberships only | no |
| Read organization | yes | yes | same organization | no |
| Select organization | yes | yes | same organization | no |
| Provision/retry | not applicable | n/a | n/a | n/a |

Tenant context is resolved from authenticated server-side membership and a transaction-local
organization setting for RLS. Client-supplied database identifiers and unauthorized organization
IDs fail closed.

## UI

- `/onboarding/organization`: Thai-first create form using React Hook Form, Zod, generated client and shared feedback components.
- Organization selector in the authenticated shell, showing only authorized organizations.
- Minimal organization-aware landing page with selected organization name and safe empty state.

Pages remain thin; feature services own API calls and query invalidation. Switching organizations clears organization-scoped TanStack Query caches before navigation.

## Logging

Use stable events: `organization.creation.started`, `organization.creation.rejected`, `organization.provisioning.started`, `organization.provisioning.completed`, `organization.provisioning.failed`, `organization.membership.owner_assigned`, `organization.selected`, and `organization.access_denied`. Log IDs, status, duration and outcome only; do not log names, slugs, credentials, prefixes or raw errors containing sensitive data.
