# BE-ADR-011

Decision: standardize active NestJS applications on the canonical backend standard.

Status: Approved implementation baseline.

Active modules use NestJS dependency injection, pragmatic clean-architecture boundaries, DTO validation, global request context, response/error contracts, redacted structured logging, configuration validation, Swagger, security headers and throttling. Authentication retains Argon2id and all approved session, CSRF, CORS, refresh-rotation and tenant-isolation guarantees. Deferred applications remain placeholders and are not assigned active workspace quality tasks.
