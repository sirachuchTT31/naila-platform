# BE-ADR-012 — Centralized SMTP Email Module

Status: Proposed; implementation requires approval of `implement-smtp-email-service`.

## Context

NaiLa needs account verification, password recovery and employee invitation email without coupling business modules to a provider. The current development email adapter is suitable for local tests but is not a production delivery mechanism.

## Decision

NestJS owns a centralized Email module with:

- `EmailService` as the application-facing service;
- an `EmailProvider` interface;
- Gmail SMTP through Nodemailer as the Phase 1 provider;
- a mock provider for automated tests;
- centralized Thai/English templates;
- typed server-only configuration and startup validation;
- sanitized structured delivery logs and stable failure handling.

SMTP supports port 465 implicit TLS (`secure=true`, `requireTLS=false`) and port 587 STARTTLS (`secure=false`, `requireTLS=true`); all other combinations are rejected. The Gmail account must be dedicated to NaiLa and authenticate with a Gmail App Password, never the account password. Auth and Employee Invitation depend on the Email service contract only. Backoffice has no email-provider dependency.

## Security and lifecycle

Tokens remain hashed at rest and are not logged or returned by email APIs. Delivery occurs after the relevant database transaction commits. A delivery failure is recorded with a sanitized provider error and does not silently mark a verification, reset or invitation token as consumed. Retry policy is bounded and detailed retry/queue infrastructure is deferred.

Automated tests select the mock provider and must fail closed if SMTP credentials are present with a real provider. Production requires runtime-injected SMTP values and a public HTTPS `APP_URL`; localhost links are development-only.

## Alternatives rejected

Resend, Amazon SES, custom email domains, a worker/queue and direct frontend delivery are not part of the current decision. They remain future provider/infrastructure options.
