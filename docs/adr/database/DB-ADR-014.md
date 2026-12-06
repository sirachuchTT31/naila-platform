# DB-ADR-014

Decision: Central database package and versioned migrations; dynamic provisioning/migration POC

Status: Superseded for active development by DB-ADR-017; historical POC evidence retained

Context: see [domain architecture](../../architecture/database.md). Original rationale/alternatives not independently recovered; do not invent. Later explicit revisions take precedence.

Evidence: `docs/adr/database/POC-DYNAMIC-TENANT-EVIDENCE.md`. PostgreSQL 17.12 and Prisma 6.19.0 validated for isolated provisioning and version-1 migration. Production migrations remain unimplemented.
