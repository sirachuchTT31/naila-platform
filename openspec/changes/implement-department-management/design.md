# Design

Department routes are nested under `/api/v1/organizations/:organizationId/departments` and `/organizations/:organizationId/departments`. Every operation resolves the authenticated user’s active membership for the URL organization before querying Prisma. Management operations require `owner` or `hr_admin` membership roles.

Codes are trimmed, uppercased and validated against `^[A-Z0-9_-]{1,64}$`. Queries use organization-scoped predicates and the existing Prisma/RLS foundation. Audit rows are written in the same transaction as mutations.
