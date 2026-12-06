# Change: Standardize Global Feedback System

## Objective

Establish one accessible feedback and error-handling standard across active NaiLa frontend and backend applications before new business features begin.

## Scope

- Add reusable feedback primitives and a provider in `packages/ui` using the existing shadcn/ui foundation and Sonner dependency where available.
- Normalize generated-client/API failures without coupling transport to presentation.
- Reconcile NestJS error mapping, validation errors, request IDs and safe logging with the existing response contract.
- Standardize structured exception logging with actual sanitized error details, operation context and request correlation while preserving safe client responses.
- Apply the standard to the six authentication journeys plus logout and session expiry.
- Document usage rules, accessibility behavior and regression evidence.

## Constraints

No database, authentication-policy, API-business, deferred-application or unrelated design changes. Preserve enumeration protection, refresh/session security, existing tokens and worktree changes.
