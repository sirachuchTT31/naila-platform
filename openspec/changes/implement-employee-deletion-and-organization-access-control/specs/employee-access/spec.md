# Employee access and deletion

## ADDED Requirements

### Requirement: Independent organization access

The system SHALL authorize each organization request using the current active membership and effective permissions for the URL organization. Creating another organization SHALL assign Owner only in the new organization and preserve existing memberships.

#### Scenario: Multiple memberships

- **WHEN** an employee of A creates C while an admin of B
- **THEN** that identity owns C and retains its distinct A and B grants

### Requirement: Logical employee deletion

The API SHALL support tenant-scoped logical deletion of an eligible employee without deleting the global User, sessions, or history. The operation SHALL atomically revoke pending invitations and the eligible organization membership, retain audit history, and exclude the employee from normal lists and selection.

#### Scenario: Protected target

- **WHEN** the target is self, Owner, administrator, or has independent role grants
- **THEN** deletion is rejected without partial state changes

#### Scenario: Cross-tenant or repeated request

- **WHEN** the target belongs to another organization or has already been deleted
- **THEN** the API returns a safe stable response without changing any tenant state

### Requirement: Permission-aware Backoffice

The Backoffice SHALL display management actions only for authorized members of the selected organization and SHALL clear or isolate prior organization protected query results on switch. The API SHALL reject unauthorized direct requests regardless of navigation visibility.

#### Scenario: Revoked membership

- **WHEN** a deleted employee uses an existing global session for the affected organization
- **THEN** organization access is denied while other active memberships remain usable

### Requirement: Invitation employee role

Successful invitation acceptance SHALL create an Employee role assignment in the same transaction as membership creation, employee linking and invitation consumption. A role-less membership SHALL NOT gain organization access. Existing suspended or revoked memberships SHALL NOT be reactivated by invitation acceptance.

#### Scenario: Accepted invitation

- **WHEN** a verified invited identity explicitly accepts an active invitation
- **THEN** the new membership receives only the seeded `employee` role and the employee is linked atomically

#### Scenario: Deleted employee

- **WHEN** a deleted employee's prior invitation is opened or accepted
- **THEN** validation rejects it without restoring membership or consuming another invitation
