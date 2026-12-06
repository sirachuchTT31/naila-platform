# Design

## OTP lifecycle

Registration issues a cryptographically random six-digit code, preserving leading zeroes. The server stores only a keyed HMAC digest, never plaintext. Each OTP expires after five minutes, allows at most five failed attempts, is single-use, and is invalidated atomically when a newer OTP is issued. Verification locks the row, checks purpose, digest, expiry, invalidation and attempts, then consumes it in the same transaction as email identity verification.

Resend requires a 60-second cooldown and is limited to five requests per email in a rolling hour. Account and IP throttling remain server-side controls. Resending invalidates prior unconsumed email-verification OTPs and does not reset aggregate failed-attempt controls.

## Proposed additive schema

Extend `auth_verification_tokens`:

- Reuse existing `token_hash VARCHAR(128)` to store the HMAC-SHA-256 digest for new `email_verification` OTP rows. No second digest column is required.
- `failed_attempts INTEGER NOT NULL DEFAULT 0`, check `failed_attempts BETWEEN 0 AND 5`.
- `invalidated_at TIMESTAMPTZ` nullable.
- `last_sent_at TIMESTAMPTZ` nullable for resend cooldown evidence.
- `resend_count INTEGER NOT NULL DEFAULT 0`, check `resend_count >= 0`.

Existing `token_hash` remains the digest for password-reset and historical link tokens. The digest algorithm is selected by purpose in application code. Existing unexpired email-verification link tokens remain valid during a bounded transition window and are not converted to OTPs. No existing token rows are deleted.

## Security

HMAC uses a server-only verification secret distinct from JWT when possible. OTP values never appear in logs, API responses, debug UI or database plaintext. Verification uses a row lock and conditional update so concurrent attempts can consume an OTP only once. Error responses remain enumeration-safe.

## Email

The verification template becomes OTP-only: prominent six-digit code, five-minute expiry, Thai-first HTML and plain text, no verification link. Password reset and employee invitation templates remain link-based.

## Backoffice

The existing verification route becomes a six-digit numeric input with `inputMode="numeric"`, paste support, leading-zero preservation, resend countdown, loading state and safe invalid/expired/attempt-limit feedback. Invitation continuation remains intact: invitation context survives register → OTP verification → login → explicit acceptance.
