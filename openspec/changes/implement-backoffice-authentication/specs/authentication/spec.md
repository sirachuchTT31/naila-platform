# Authentication

## ADDED Requirements

### Requirement: Backoffice authentication surface

The Backoffice SHALL provide the approved login, registration, verification, resend, recovery and reset routes using shared UI primitives and the existing authentication API.

#### Scenario: Login renders with shared security-aware client

- **WHEN** an unauthenticated user visits `/login`
- **THEN** the page renders the shared AuthLayout and the client sends requests with credentials and CSRF handling preserved

### Requirement: Contract-generated client

The repository SHALL export the NestJS OpenAPI contract and generate typed client functions and models with Orval.

#### Scenario: Contract generation is reproducible

- **WHEN** `npm run contracts:export` and `npm run api-client:generate` are executed
- **THEN** the contract and generated client are regenerated from the current API source

### Requirement: Browser acceptance coverage

The repository SHALL run Playwright accessibility, keyboard, responsive and screenshot checks against the Backoffice.

#### Scenario: Approved visual references are captured

- **WHEN** the Playwright suite runs
- **THEN** it validates 1440x900 and 390x844 login references and reports accessibility violations

### Planned email delivery

Account verification, resend and password-reset email delivery SHALL use the centralized NestJS Email module when `implement-smtp-email-service` is approved. This authentication change retains the mock/development adapter for tests and does not enable real SMTP delivery.
