# Design

Employee routes are nested under `/api/v1/organizations/:organizationId/employees` and `/organizations/:organizationId/employees`. Active organization membership is required for reads; `owner` or `hr_admin` is required for mutations. Every operation uses transaction-local tenant context and organization predicates.

New employees require `firstName` and `lastName`; legacy records with null names remain readable. Display name resolves as explicit value, first/last combination, then employee code. Department and membership assignments must belong to the same organization; new assignments require an active department. Employee deactivation never suspends memberships, users or sessions.
