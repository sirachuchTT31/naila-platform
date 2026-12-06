# Email Service Requirements

## Requirement: provider boundary

The backend SHALL send application email through `EmailService` and an `EmailProvider` interface.

## Requirement: provider selection

The service SHALL use Gmail SMTP with STARTTLS in the current production-intended implementation and a mock provider in automated tests.

## Requirement: authentication email

The service SHALL support email verification, verification resend and password reset templates while preserving existing token hashing, expiry and one-time consumption rules.

## Requirement: invitation email

The service SHALL support employee invitation delivery without changing invitation validation, identity matching, membership authorization or tenant isolation.

## Requirement: failure handling

Delivery failures SHALL preserve safe client responses, emit sanitized structured logs and avoid consuming or falsely completing the underlying token lifecycle.

## Requirement: secret boundary

SMTP credentials SHALL remain server-only and SHALL never be present in browser bundles, API responses, logs or documentation.
