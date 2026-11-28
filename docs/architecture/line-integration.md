# Line-Integration Architecture v1.0 — consolidated decision record

Source: conversation review/available decision summaries; not a verbatim original architecture file. See SOURCE_REGISTER.md.

- **LINE-ADR-001** — Central LINE OA

- **LINE-ADR-002** — Messaging API + LINE Login under same provider per environment

- **LINE-ADR-003** — Official Node.js SDK + provider-independent gateway

- **LINE-ADR-004** — One LIFF app per environment + Next.js routing

- **LINE-ADR-005** — Server-side LINE ID token verification + internal session

- **LINE-ADR-006** — One-time group code + authenticated backoffice confirmation

- **LINE-ADR-007** — Global group registry; one group one tenant; unlink/relink

- **LINE-ADR-008** — Verified invitation + LIFF identity + employee mapping

- **LINE-ADR-009** — Six default rich menu URI actions + backend authorization

- **LINE-ADR-010** — REVISED: direct chatbot postback approval + LIFF + Backoffice; private push to registered linked assigned approver

- **LINE-ADR-011** — Raw body signature verification + routing + idempotency

- **LINE-ADR-012** — Allowlisted commands; ignore normal group conversation

- **LINE-ADR-013** — Post-commit notification + delivery logs + manual retry; no outbox

- **LINE-ADR-014** — Summary contract + privacy; automatic delivery deferred

- **LINE-ADR-015** — Global routing + dynamic tenant notification tables

- **LINE-ADR-016** — Estimated tenant usage + OA quota monitoring + priority

- **LINE-ADR-017** — Tenant isolation, secrets, minimization, audit

- **LINE-ADR-018** — LINE POC before implementation; preserve deferred scope

## Implementation guidance
Rich menu: request, balance, calendar, history, approval, account. Group membership never creates employee automatically. Private Flex Message to linked assigned approver; approve/reject postback or view LIFF. Signed raw webhook, private chat source, verified LINE user, current membership/assignment, request state, expiry and dedup checks; shared approval use case and atomic ledger transaction. Proposed opaque hashed action token, channel metadata and LIFF rejection reason flow require schema/spec reconciliation. Notification failure must not undo committed leave. Manual recovery via delivery logs; crash gap without outbox acknowledged. Group messages minimize personal data; no medical reason/documents/balance by default. Quota and cost not validated; POC push/reply/group usage, identity mapping, postback, duplicate/concurrent actions, cookie compatibility. No automatic summary or retry yet.
