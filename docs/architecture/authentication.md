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
