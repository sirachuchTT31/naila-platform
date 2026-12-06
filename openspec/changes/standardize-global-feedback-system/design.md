# Design

## Feedback layers

`packages/ui` owns presentational primitives: Toast, InlineAlert, FormFieldError, ConfirmationDialog, LoadingState, ErrorState and EmptyState. A single provider mounts once in each active frontend application. Feature code selects the presentation surface; the API transport only returns normalized typed errors.

## Error flow

Generated API calls pass through the existing cookie/CSRF/refresh transport. A shared normalizer maps response envelopes, stable error codes, validation fields, auth/session failures, rate limits, network failures and unknown failures to a typed error model. Feature hooks decide inline error versus toast; transport never emits notifications.

## Backend contract

Retain the `data`/`meta`/`error` envelope and request ID. The exception filter maps validation and known application errors to stable safe codes, preserves status semantics, redacts internal causes and logs structured details server-side only.

## Exception logging standard

The single exception boundary logs actual sanitized `error.name`, `error.message`, `error.code`, `error.stack`, `error.cause`, `requestId`, module context, event, HTTP method, sanitized route, status and duration when available. Expected validation/business failures use DEBUG/WARN; unexpected, database, external-provider and startup failures use the applicable ERROR/FATAL policy. Unknown thrown values are normalized safely, original causes are preserved when wrapping, and Pino-compatible serializers prevent passwords, tokens, cookies, connection strings, SQL parameters and sensitive personal data from reaching logs. Services and interceptors do not duplicate exception logging.

## Presentation policy

Field failures are inline; form-level business failures use InlineAlert; standalone mutation failures use an error toast; successful mutations use success toast when useful; destructive actions require confirmation; query failures use retryable ErrorState. Duplicate surfaces and duplicate notifications are suppressed. Non-idempotent mutations are never automatically retried.

## Authentication application

Apply the shared provider and normalized errors to login, registration, verification, resend, forgot/reset password, logout and session expiration without changing auth endpoints, token handling, CSRF, CORS or enumeration-safe responses.
