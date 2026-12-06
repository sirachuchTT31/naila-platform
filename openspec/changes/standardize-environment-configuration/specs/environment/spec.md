# Environment Configuration

## ADDED Requirements

### Requirement: Deterministic application configuration

The API SHALL load configuration from deterministic application-owned files in non-production modes and runtime variables in production.

#### Scenario: Production isolation

- **WHEN** the API starts with `NODE_ENV=production`
- **THEN** it does not load local environment files and fails when required runtime configuration is absent

### Requirement: Fail-closed test database access

Test tooling SHALL require `naila_test` and the approved runtime and DDL roles before database operations.

#### Scenario: Wrong database or role

- **WHEN** either test URL points elsewhere or uses another role
- **THEN** the operation fails before connecting to application fixtures
