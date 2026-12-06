# Specifications

- Employee codes are trimmed and uppercased, unique per organization and never globally unique.
- List supports search, department/status filters, pagination and actual summary totals.
- Create/update validate email and employment dates; no login account is created.
- Deactivate/reactivate are status updates only and create lifecycle audit events.
- Cross-organization reads, writes, department assignment and membership assignment are rejected.
- No invitation, leave, payroll or attendance behavior is included.
