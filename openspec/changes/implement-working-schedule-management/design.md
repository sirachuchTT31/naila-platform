# Design

## Business model

Each organization may have many schedules and exactly one active default schedule. A schedule has an organization timezone, lifecycle status and an effective interval. A weekly rule exists for Monday through Sunday; non-working days have no working interval. Working intervals are same-day only; `end_time` must be after `start_time`. Breaks are same-day, non-overlapping intervals contained inside the working interval. Net working minutes are calculated by the backend as working duration minus breaks and are never accepted from clients.

## Proposed physical schema

### `work_schedules` — logical identity

- `id UUID` primary key, server generated.
- `organization_id UUID` not null, tenant key and foreign key to `organizations` with cascade on organization deletion.
- `name VARCHAR(160)` not null.
- `description VARCHAR(500)` nullable.
- `status VARCHAR(20)` not null, `active` or `inactive`, default `active`.
- `created_at`, `updated_at` TIMESTAMPTZ not null.
- Unique `(id, organization_id)` for same-organization references.
- Unique `(organization_id, name)` for active logical identities, subject to owner confirmation.

### `work_schedule_versions` — immutable effective snapshots

- `id UUID` primary key, server generated.
- `organization_id UUID` not null.
- `work_schedule_id UUID` not null.
- `timezone VARCHAR(64)` not null, copied from the organization or explicitly selected.
- `effective_from DATE` not null.
- `effective_to DATE` nullable; the interval is inclusive at the start and exclusive at the end.
- `is_default BOOLEAN` not null, default false.
- `created_at` TIMESTAMPTZ not null.
- Same-organization foreign key `(work_schedule_id, organization_id)` to `work_schedules`.
- Check `effective_to IS NULL OR effective_to > effective_from`.
- Exclusion constraint prevents overlapping periods for the same logical schedule and prevents overlapping default periods within an organization.
- Index `(organization_id, effective_from, effective_to)` and `(organization_id, work_schedule_id, effective_from)`.

Versions are immutable after they become effective or are referenced by an assignment/calculation. A future change is a new version; no scheduler is required because resolution uses the requested organization-local date.

### `work_schedule_days`

- `id UUID` primary key.
- `organization_id UUID` not null.
- `work_schedule_version_id UUID` not null.
- `day_of_week SMALLINT` not null, range 1–7 (Monday–Sunday).
- `is_working_day BOOLEAN` not null.
- `start_time TIME` nullable.
- `end_time TIME` nullable.
- `net_working_minutes INTEGER` not null, backend-derived and constrained nonnegative.
- Unique `(work_schedule_version_id, day_of_week)`.
- Unique `(id, organization_id)` for same-organization break references.
- Same-organization foreign key `(work_schedule_version_id, organization_id)` to `work_schedule_versions`.
- Check: non-working days have null times and zero minutes; working days require both times and `end_time > start_time`.

### `work_schedule_breaks`

- `id UUID` primary key.
- `organization_id UUID` not null.
- `work_schedule_day_id UUID` not null.
- `start_time TIME` not null.
- `end_time TIME` not null.
- Same-organization foreign key `(work_schedule_day_id, organization_id)`.
- Check `end_time > start_time`.
- Application transaction validation rejects overlapping breaks and breaks outside the day interval.
- Index `(organization_id, work_schedule_day_id, start_time)`.

### `employee_schedule_assignments`

- `id UUID` primary key.
- `organization_id UUID` not null.
- `employee_id UUID` not null.
- `work_schedule_id UUID` not null.
- `effective_from DATE` not null.
- `effective_to DATE` nullable; must be on/after `effective_from`.
- `created_at` TIMESTAMPTZ not null.
- Same-organization composite foreign key to `employees` and `work_schedules`.
- Index `(organization_id, employee_id, effective_from DESC)` and `(organization_id, work_schedule_id)`.
- Exclusion constraint prevents overlapping effective assignments for the same employee. Assignment creation and updates also take a deterministic employee advisory lock before checking the constraint.

Schedule deactivation is an application transaction that takes an organization lock, checks current and future default and assignment references, and rejects the change when any such reference exists. Historical-only references do not block deactivation. A database trigger or restricted DML boundary must prevent deleting referenced schedules and mutating published version/day/break content; only a controlled `effective_to` closure is allowed.

An assignment history table is preferred over a mutable `employees.work_schedule_id` so prior leave calculations retain the schedule effective on the leave date. The active assignment is the row whose interval contains the date; no assignment means the organization default applies.

## Historical preservation

Once a schedule version has been referenced by an assignment or leave calculation, its days and breaks are immutable. A future edit creates a new effective schedule snapshot; existing rows are not rewritten. Resolution is assignment version for the requested date, then default version for that date, otherwise `working_schedule_not_configured`. The current feature does not implement the leave calculation engine, but exposes effective dates and integer net minutes required by that future engine.

## API and authorization

All routes are nested under `/api/v1/organizations/:organizationId`. Read access requires active organization membership. Create, update, default changes, lifecycle changes and employee assignment require `owner` or `hr_admin` (or a separately approved schedule-management permission). The URL organization is only a lookup key; membership and RLS are authoritative.

Mutations set transaction-local RLS context, validate all same-organization references, write the mutation and audit event atomically, and never call external services inside the transaction.

## UI

Add `/organizations/[organizationId]/schedules` using the existing shell and management-page pattern: page header, schedule list, default/status badges, create/edit form, weekly day editor, break editor, default action, deactivate/reactivate confirmation, employee assignment view/action, loading/empty/error states and shared feedback. Use Thai-first labels, generated client functions, organization-scoped query keys and responsive shadcn/ui components.
