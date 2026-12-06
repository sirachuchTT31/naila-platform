# DB-ADR-015

Decision: Isolation, transaction, ledger and migration tests

Status: Historical regression baseline; active tenant isolation is governed by DB-ADR-017

Context: see [domain architecture](../../architecture/database.md). Original rationale/alternatives not independently recovered; do not invent. Later explicit revisions take precedence.

Regression requirement: preserve tenant isolation, SQL injection, transaction rollback, concurrent provisioning, migration repeatability and runtime/DDL permission tests. The shared runtime role does not provide database-enforced tenant isolation.

Foundation validation: the isolated `naila_test` suite passed same-organization FK enforcement, invitation token-hash routing, seeded access-control rows, migration repeatability, rollback, identifier safety, concurrent provisioning and runtime DDL denial.
