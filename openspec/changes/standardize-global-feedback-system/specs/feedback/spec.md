# Feedback and Error Handling

## ADDED Requirements

### Requirement: Shared accessible feedback primitives

The active frontend applications SHALL use shared feedback primitives from `packages/ui` with semantic tokens, keyboard access, screen-reader announcements and responsive behavior.

#### Scenario: Feedback variants

- **WHEN** a feature presents success, error, warning or informational feedback
- **THEN** it uses the shared provider or InlineAlert and exposes an accessible title/message without arbitrary feature-local styling

### Requirement: Normalized API errors

The frontend SHALL normalize API, validation, auth, rate-limit, network, timeout and unknown failures into a typed error model without notifications from the transport layer.

#### Scenario: Validation response

- **WHEN** the API returns structured field validation errors
- **THEN** matching fields receive inline errors and the form does not also duplicate the same message as a toast

### Requirement: Safe backend error contract

The API SHALL preserve status semantics and the approved response envelope while returning stable safe error codes, request IDs and no stack traces, database details, credentials or raw tokens.

#### Scenario: Unexpected server failure

- **WHEN** an unhandled exception occurs
- **THEN** the client receives a generic internal error with correlation ID and sensitive details remain in redacted server logs only

### Requirement: Authentication feedback policy

Authentication screens SHALL apply the shared feedback rules while preserving account enumeration protection and session security behavior.

#### Scenario: Session expiry

- **WHEN** an authenticated request expires and refresh cannot recover it
- **THEN** centralized session handling presents at most one user-facing notification and routes the user safely to authentication

### Requirement: Diagnostic exception logging

The backend SHALL log actual sanitized exception messages and structured diagnostic context at the single exception boundary while keeping public responses safe and stable.

#### Scenario: Expected validation failure

- **WHEN** registration receives an invalid password
- **THEN** logs contain the sanitized original validation message, stable code, request ID, operation context and HTTP metadata at the configured DEBUG/WARN level, while the client receives only the approved safe error contract

#### Scenario: Unexpected or infrastructure failure

- **WHEN** a service, database, external provider or startup operation throws
- **THEN** logs contain the sanitized original message, applicable error code, cause/stack and operation context at ERROR/FATAL without exposing secrets or internal details to the client
