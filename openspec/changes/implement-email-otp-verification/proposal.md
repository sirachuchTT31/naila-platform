# Proposal: implement-email-otp-verification

Replace account email verification links with six-digit email OTP verification while preserving the existing centralized EmailModule, Gmail SMTP provider, password-reset links, employee invitation links and authentication architecture.

This change covers registration verification only. It does not change JWT, sessions, refresh tokens, password reset or employee invitation token flows. The database change is additive and requires owner approval before migration execution.
