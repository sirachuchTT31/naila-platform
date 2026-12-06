# DB-ADR-016

Decision: Dynamic Table Prefix + Global Tables; supersedes shared tenant table baseline

Status: Superseded for active development by DB-ADR-017; historical evidence retained

Context: see [domain architecture](../../architecture/database.md). Original rationale/alternatives not independently recovered; do not invent. Later explicit revisions take precedence.

Validated locally with PostgreSQL 17.12 and Prisma 6.19.0. Prefixes are registry-issued and strictly validated; clients never provide physical table names or prefixes. Production access must use the centralized adapter and authorized server-side membership.
