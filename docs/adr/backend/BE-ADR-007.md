# BE-ADR-007

Decision: Prisma with tenant repository abstraction; dynamic SQL POC required

Status: Approved baseline; local POC PASS

Context: see [domain architecture](../../architecture/backend.md). Original rationale/alternatives not independently recovered; do not invent. Later explicit revisions take precedence.

Validated approach: Prisma 6.19.0 for global models and transactions plus a centralized tenant adapter for dynamic identifiers. Raw SQL is restricted to approved database infrastructure boundaries; values remain parameterized and identifiers strictly validated.
