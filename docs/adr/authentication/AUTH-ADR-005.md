# AUTH-ADR-005

Decision: Global user + multiple verified identities

Status: Approved baseline (consolidated)

Context: see [domain architecture](../../architecture/authentication.md). Original rationale/alternatives not independently recovered; do not invent. Later explicit revisions take precedence.
# Current implementation note: email verification OTP

Registration verification uses a six-digit code with a dedicated HMAC-SHA-256 secret, five-minute expiry, single-use consumption and bounded attempts. Existing verification links are accepted only until their original expiry during transition. Password-reset and employee invitation links remain separate. NestJS and the centralized EmailModule own delivery; the browser never receives the plaintext code from the API.

Acceptance note: registration and resend commit their challenge before SMTP delivery. A failed SMTP call preserves the unverified account and a later resend path. With no outbox or queue, delayed or uncertain delivery can make an older email contain an invalidated code; only the newest committed challenge is valid. Real SMTP UAT and database-backed concurrency tests remain open.
