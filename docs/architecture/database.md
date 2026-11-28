# Database Architecture v1.0 — consolidated decision record

Source: conversation review/available decision summaries; not a verbatim original architecture file. See SOURCE_REGISTER.md.

- **DB-ADR-001** — Data integrity, domain ownership, migration standards

- **DB-ADR-002** — Verified tenant context; revised storage isolation via trusted registry and resolver; RLS applicability requires POC

- **DB-ADR-003** — snake_case; UUID v7 candidate; data type standards

- **DB-ADR-004** — 35 candidate entities in 8 domains; reconcile physical mapping

- **DB-ADR-005** — Separate user, employee, membership and RBAC

- **DB-ADR-006** — Effective-dated immutable policy versions

- **DB-ADR-007** — Leave request segments and state transitions

- **DB-ADR-008** — Append-only ledger + balance snapshot

- **DB-ADR-009** — Integer minutes + decimal entitlement

- **DB-ADR-010** — Constraints and query-based indexes

- **DB-ADR-011** — Atomic transactions, locking, idempotency

- **DB-ADR-012** — Archive/deactivate, immutable history, privacy

- **DB-ADR-013** — Private object storage + PostgreSQL metadata

- **DB-ADR-014** — Central database package and versioned migrations; dynamic provisioning/migration POC

- **DB-ADR-015** — Isolation, transaction, ledger and migration tests

- **DB-ADR-016** — Dynamic Table Prefix + Global Tables; supersedes shared tenant table baseline

## Implementation guidance
Global identity, organizations, memberships, registry and routing; tenant business tables use immutable registry-issued prefix, never company name or request-supplied identifiers. Example org_000001_employees is illustrative. Provision standard tables and constraints before activating tenant; track version, failure and retry. Separate privileged DDL from runtime DML. Prisma static models cannot be assumed to support dynamic table names; POC safe identifier resolution, parameterized values, transactions, migration fan-out, recovery and isolation before core implementation. No production DDL yet.
Candidate domains/entities (historical logical model, not final physical schema): identity: users, user_identities, organization_memberships, roles, permissions, role_permissions, membership_roles; organization: organizations, departments, employees, employee_invitations; schedule: work_schedules, work_schedule_days, organization_holidays; policy: leave_types, leave_policies, leave_policy_versions, leave_policy_assignments; request: leave_requests, leave_request_segments, leave_approvals, leave_request_history, leave_attachments; balance: leave_accounts, leave_balance_ledger; LINE: line_group_links, line_link_tokens, line_webhook_events, notification_settings, notification_logs; platform: subscription_plans, subscriptions, billing_transactions, audit_logs, platform_admin_assignments. Registry/auth/action entities added conceptually; reconcile names and placement in approved schema change.
Available = entitlement - reserved - consumed. Reserve pending, approve moves reserved to consumed, reject releases, cancel refunds per policy. Ledger append-only; adjustment/reversal audited. Snapshot policy and schedule. Use integer minutes, date/timestamptz, integer satang, decimal entitlement. Prevent overlaps across leave types; lock employee/account deterministically, retry safe conflicts, atomic transaction. No external API inside transaction. UUID v7, RLS, cross-period rules and physical constraints remain POC/design items.
