# Organization Onboarding

## ADDED Requirements

### Requirement: Verified user organization creation

The API SHALL allow an authenticated, email-verified user without membership to create a validated organization with a server-generated tenant identity.

#### Scenario: Successful creation

- **WHEN** a verified user submits a unique valid name, slug and timezone
- **THEN** the API provisions the tenant, assigns the creator active Owner membership and returns an active organization summary

### Requirement: Activation follows provisioning

An organization SHALL NOT become active until all required versioned tenant migrations complete successfully.

#### Scenario: Provisioning failure

- **WHEN** tenant DDL or migration fails
- **THEN** the operation records a sanitized failure, leaves no active organization, and supports safe idempotent retry without partial tenant access

### Requirement: Trusted tenant isolation

All organization access SHALL derive tenant context from server-side authenticated membership and the trusted registry.

#### Scenario: Cross-tenant access

- **WHEN** a user requests another organization without an active membership
- **THEN** the API rejects access without resolving or exposing its physical table prefix

### Requirement: Idempotent concurrent creation

Organization creation SHALL prevent duplicate organizations and duplicate provisioning under retries and concurrent submissions.

#### Scenario: Duplicate submission

- **WHEN** the same idempotency key or unique slug is submitted concurrently
- **THEN** one organization is created and the other request receives the existing safe result or a stable conflict response

### Requirement: Organization-aware Backoffice

Backoffice SHALL guide verified users without memberships through onboarding and show only authorized organizations in selection and landing states.

#### Scenario: Organization switch

- **WHEN** a user selects another authorized organization
- **THEN** organization-scoped query caches are cleared before the new context is used
