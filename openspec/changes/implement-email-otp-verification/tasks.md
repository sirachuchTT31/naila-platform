# Tasks

- [x] Approve the additive auth verification schema and legacy link-token transition.
- [x] Add Prisma fields, constraints and versioned migration after approval. Applied to naila_db; owner confirmed Prisma generation.
- [x] Implement keyed OTP generation, digesting, issuance, invalidation and atomic verification.
- [x] Recover duplicate unverified registration through bounded resend without changing credentials; keep verified registrations silent and handle uniqueness races. Focused Mock tests cover new, duplicate, cooldown, SMTP failure and uniqueness-race paths.
- [x] Update registration feedback to avoid claiming mail delivery, retain generated-client submission, and provide login and password-recovery navigation. API OTP Mock suite: 15 passed; Backoffice transport suite: 5 passed; affected API/Backoffice lint, typecheck and build passed; OpenSpec strict validation passed.
- [x] Implement cooldown, hourly/account/IP throttling and attempt limits. Account limits are checked on both verify and resend across verification-token history; IP limit uses the existing auth-route middleware. Mock tests cover cooldown and cross-challenge attempts; database-backed concurrency remains deferred.
- [x] Update Auth DTOs, Swagger/OpenAPI and generated client.
- [x] Update verification email HTML/plain-text templates without changing reset/invitation links.
- [x] Update Backoffice OTP input, resend countdown, feedback and invitation continuation.
- [ ] Add database-backed concurrency, expiry, reuse, throttling and delivery-failure tests. Destructive fixtures are forbidden in naila_db; mock tests cover expiry, reuse, cooldown and delivery failure.
- [x] Run applicable authentication tests, typecheck, lint, build, OpenAPI drift and OpenSpec strict validation. API Mock tests: 17 passed; Backoffice tests: 5 passed. API and Backoffice lint/typecheck/build, `api-client:check` and `openspec validate implement-email-otp-verification --strict --no-interactive` passed. Database-backed regression remains deferred by owner decision.

## Final acceptance review (pending)

- [x] Source review: registration passes the registered email to EmailService; verification uses a six-digit HMAC digest; password reset and invitation remain link based. The legacy verification branch accepts only unexpired, unused rows with `last_sent_at IS NULL`.
- [x] Source review: Backoffice renders six visual slots from one numeric input; native paste and leading zeroes are preserved. The email is disabled when arriving from registration with `?email=`. Browser accessibility and actual Gmail delivery still require owner UAT.
- [x] Mock regression: cross-challenge failed attempts now block verification at five; resend enforces the rolling-hour count and cooldown. This does not replace database-backed concurrency testing.
- [x] Generated-client Git baseline: commit `d49a446` contains only the reviewed OpenAPI contract, generated client, model index, all 34 new models, fetcher and generation/check configuration. `api-client:check` passes after the commit.
- [x] OpenSpec strict validation: pinned `@fission-ai/openspec@2.2.0`, converted the existing flat `specs.md` into its canonical capability delta without adding requirements, and validated this change with exit status 0.
- [x] Resolve identified implementation risks: Orval generates relative paths with a shared fetcher, Backoffice supplies `NEXT_PUBLIC_API_URL`, and the generated transport preserves backend status, code, request ID and validation fields. Registration and resend commit before SMTP; Mock tests cover transaction failure, delivery failure and successful post-commit delivery. Real delivery and database concurrency remain pending.

## Remediation evidence

- [x] API Mock tests cover transaction failure without email, post-commit success, post-commit SMTP failure, aggregate attempt/resend limits, legacy verification and link-based password-reset/invitation templates.
- [x] Backoffice transport tests cover configured URL selection, stable OTP/error codes, rate limiting, delivery failure, request ID, validation fields and missing-URL failure. New generated fetcher requires the Backoffice-provided API origin; it has no host fallback.
- [ ] Owner Gmail SMTP UAT is pending confirmation. Database-backed concurrent issuance/verification tests are deferred and explicitly accepted for this local-development phase; they are not marked passed. No test database may be created or contacted under the current owner instruction.
