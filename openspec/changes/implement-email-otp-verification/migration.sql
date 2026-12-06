-- DRAFT ONLY. Do not execute before owner approval.
-- Target naila_db and naila_test only, using the existing migration roles.

ALTER TABLE auth_verification_tokens
  ADD COLUMN failed_attempts INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN invalidated_at TIMESTAMPTZ,
  ADD COLUMN last_sent_at TIMESTAMPTZ,
  ADD COLUMN resend_count INTEGER NOT NULL DEFAULT 0;

ALTER TABLE auth_verification_tokens
  ADD CONSTRAINT auth_verification_tokens_failed_attempts_check
    CHECK (failed_attempts BETWEEN 0 AND 5),
  ADD CONSTRAINT auth_verification_tokens_resend_count_check
    CHECK (resend_count >= 0);

CREATE INDEX auth_verification_tokens_otp_lookup_idx
  ON auth_verification_tokens (token_hash, purpose, expires_at)
  WHERE purpose = 'email_verification';

-- The application must validate the legacy token_hash transition and preserve
-- existing password-reset/link rows. No destructive change or existing-row
-- deletion is permitted in this draft.
