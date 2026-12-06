# Specifications

## Business rules

- Schedule names are required and unique within an organization.
- Timezone must be a valid IANA timezone; the organization timezone is the default.
- Days are Monday through Sunday; at least one working day is required for an active schedule.
- Same-day schedules only; overnight and rotating schedules are rejected.
- Breaks must be contained within working hours, ordered and non-overlapping.
- Net working minutes are calculated server-side.
- Only one active default schedule exists per organization.
- Inactive schedules cannot receive new assignments but remain readable for history.
- Existing assignments and historical schedule data are not deleted by lifecycle actions.

## API contract

- `GET /api/v1/organizations/:organizationId/work-schedules`
- `POST /api/v1/organizations/:organizationId/work-schedules`
- `GET /api/v1/organizations/:organizationId/work-schedules/:scheduleId`
- `PATCH /api/v1/organizations/:organizationId/work-schedules/:scheduleId`
- `POST /api/v1/organizations/:organizationId/work-schedules/:scheduleId/default`
- `POST /api/v1/organizations/:organizationId/work-schedules/:scheduleId/activate`
- `POST /api/v1/organizations/:organizationId/work-schedules/:scheduleId/deactivate`
- `GET /api/v1/organizations/:organizationId/employees/:employeeId/schedule-assignments`
- `POST /api/v1/organizations/:organizationId/employees/:employeeId/schedule-assignments`
- `PATCH /api/v1/organizations/:organizationId/employees/:employeeId/schedule-assignments/:assignmentId`

DTOs validate UUIDs, names, statuses, IANA timezone, day numbers, ISO dates, `HH:mm` times, nonnegative derived values exclusion, and bounded page parameters. Clients cannot submit `net_working_minutes` as authoritative data.

## Security

Missing or unauthorized organization context fails closed. Every query includes organization scope and runs with transaction-local RLS context. Cross-tenant employee or schedule references return safe not-found/authorization errors. No frontend database access or client-supplied physical identifiers.

## Compatibility

The design supports future full-day, half-day, hourly and multi-day leave by resolving an employee’s effective schedule and organization timezone for each local calendar date, then consuming integer working minutes. Organization holidays will subtract whole or partial working intervals. Leave policy snapshots remain separate and are not implemented here.
