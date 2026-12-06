# Specifications

## API

- List supports `search`, `status`, `page` and `pageSize`.
- Create and update validate name, code, description and status.
- Duplicate `(organization_id, code)` and `(organization_id, name)` return a safe conflict response.
- Deactivate/reactivate update status; delete is not exposed.
- Unauthorized membership and cross-organization access return safe authorization/not-found responses.

## UI

- `/organizations/[organizationId]/departments` renders real API data, search/filter/pagination, dialogs and confirmation actions.
- Loading, empty, error and mutation feedback states use shared components.
