# Design

## Invitation lifecycle

Invitations are `pending`, `accepted`, `expired`, or `revoked`. Tokens are generated with cryptographic randomness; only a hash is stored. A transaction locks the invitation and employee during acceptance, verifies the authenticated verified identity, creates/reuses only the appropriate membership, links the employee, and marks the invitation accepted.

## Required additive migration

Add to `employee_invitations`:

- `status varchar(20) not null default 'pending'`
- `revoked_at timestamptz null`
- `created_by_membership_id uuid null`
- composite foreign key `(created_by_membership_id, organization_id)` to organization memberships
- checks for lifecycle values and `revoked_at` consistency
- partial unique index for one pending invitation per `(organization_id, employee_id)`

Existing rows are backfilled as `pending`; no data is deleted. The migration must be applied only to authorized local databases after review.
