-- Additive email OTP lifecycle metadata. Existing password-reset and legacy
-- email-verification link rows remain valid and are not rewritten.
alter table auth_verification_tokens
  add column if not exists failed_attempts integer not null default 0,
  add column if not exists invalidated_at timestamptz,
  add column if not exists last_sent_at timestamptz,
  add column if not exists resend_count integer not null default 0;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'auth_verification_tokens_failed_attempts_check') then
    alter table auth_verification_tokens add constraint auth_verification_tokens_failed_attempts_check check (failed_attempts between 0 and 5);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'auth_verification_tokens_resend_count_check') then
    alter table auth_verification_tokens add constraint auth_verification_tokens_resend_count_check check (resend_count >= 0);
  end if;
end $$;

create index if not exists auth_verification_tokens_otp_lookup_idx
  on auth_verification_tokens (token_hash, purpose, expires_at)
  where purpose = 'email_verification';
