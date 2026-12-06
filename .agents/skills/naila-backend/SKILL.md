---
name: naila-backend
description: Apply NaiLa backend standards when working on relevant changes.
---
# Workflow
1. Read relevant architecture/ADR and active approved spec.
2. NestJS layers, public module contracts, DTOs, OpenAPI and atomic use cases.
3. Verify relevant acceptance criteria and report actual results.
4. Stop on unresolved decisions or deferred dependencies.

## Permanent implementation standard

Use `docs/standards/nestjs-backend-standard.md` for NestJS module boundaries, DTO validation, global response/error handling, request context, redacted structured logging, configuration validation, Swagger, security headers and quality scripts. Preserve approved Argon2id authentication and tenant isolation guarantees.
Exception logs must retain actual sanitized messages, causes, codes and request/operation context at one Pino-compatible boundary without exposing secrets or duplicating logs.
Use `docs/standards/environment-configuration-standard.md` for deterministic app-owned environment loading and runtime/test separation.
