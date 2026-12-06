# Authentication Architecture v1.0 — consolidated decision record

Source: conversation review/available decision summaries; not a verbatim original architecture file. See SOURCE_REGISTER.md.

- **AUTH-ADR-001** — NestJS owns internal identity and session

- **AUTH-ADR-002** — REVISED: Gmail + password for Web Backoffice; LINE identity for LIFF; Google OAuth future-ready

- **AUTH-ADR-003** — Server-side LINE ID token verification + internal session

- **AUTH-ADR-004** — REVISED: Gmail + password web login; secure OAuth flow deferred

- **AUTH-ADR-005** — Global user + multiple verified identities

- **AUTH-ADR-006** — Short-lived JWT + PostgreSQL rotating refresh sessions

- **AUTH-ADR-007** — HttpOnly Secure cookie, revocation, audience

- **AUTH-ADR-008** — Standard roles + delegated permissions; no custom role builder

- **AUTH-ADR-009** — RBAC + ownership + assignment + business policy

- **AUTH-ADR-010** — Verified membership + tenant-scoped token + organization switching

- **AUTH-ADR-011** — Trusted registry + allowlisted table resolver + isolation POC

- **AUTH-ADR-012** — Verified one-time employee invitation/group code + audit

- **AUTH-ADR-013** — Separate staff session + MFA + temporary support access; admin later

- **AUTH-ADR-014** — Global session, token, security event and invitation entities; password credential mapping to reconcile

- **AUTH-ADR-015** — Default deny, security testing, revocation, privacy

## Implementation guidance
Gmail address + local password is not Google OAuth and must never request Google account password. LINE login remains independent. Verified identity linking; never merge by unverified email. Proposed implementation safeguards: Argon2id password hashing, email verification, reset token hashing/expiry, rate limiting, CSRF protection, secure cookies, refresh rotation/reuse detection; finalize in auth spec. Server resolves tenant from verified active membership; never trust client prefix. Role plus resource ownership and assignment; default deny. Separate staff audience/session, MFA and audited time-limited support access before admin launch.

Password policy: 10–128 characters across registration, reset and change flows.

Repeat registration for an unverified email uses the existing OTP resend cooldown and aggregate limits without changing its password or profile. Verified emails receive no registration OTP. Registration gives the same public acknowledgement for all account states, including post-commit mail failure; the UI must not claim delivery. SMTP failures are recorded server-side, and the user can request another code after cooldown.

## Email delivery boundary

Registration verification now issues a six-digit email OTP through the backend EmailModule. The OTP is stored as a keyed HMAC digest, expires after five minutes, and is consumed atomically with identity verification. Existing unexpired verification links remain valid during the transition; password reset and employee invitation links are unchanged. The root `.env` must supply a dedicated server-only `AUTH_OTP_SECRET` of at least 32 bytes. SMTP failures preserve the unverified account so the user can request a new code.

Email verification, verification resend and password-reset messages use the centralized NestJS Email module. Gmail SMTP uses a dedicated account and App Password; it is not Google OAuth and the Gmail account password must never be used. The Email module owns templates, provider selection, failure handling and sanitized logging. Registration and resend commit their verification challenge before SMTP delivery. A failed resend delivery returns a safe error; the unverified account can request another code after the cooldown. The latest committed challenge is authoritative, so a delayed earlier email may contain a code that is no longer valid. Raw verification and reset tokens must never enter logs.

Employee invitation email uses the same service and provider boundary. Invitation validation and acceptance remain owned by the Employee Invitation module and NestJS authentication; the Backoffice never sends email directly. Provider replacement, custom domains and transactional email services are future options and are not implemented by this decision.
