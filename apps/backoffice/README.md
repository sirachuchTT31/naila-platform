# Backoffice authentication boundary

The browser keeps the short-lived access token in memory only. The backend owns the refresh session in the `naila_refresh` HttpOnly, Secure, SameSite cookie scoped to `/api/v1/auth`. State-changing requests copy the readable `naila_csrf` cookie into `x-csrf-token`; the server validates the pair. A failed access-token request performs one single-flight refresh, and a `BroadcastChannel` shares the replacement access token or logout event across tabs without persisting credentials. The browser never accepts tenant identifiers, physical table names or authorization decisions from the client.

The Backoffice calls the existing NestJS endpoints directly through the typed auth boundary in `src/features/auth/api.ts`. OpenAPI client generation remains a repository prerequisite because no checked-in OpenAPI artifact or generator configuration currently exists.
