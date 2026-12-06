---
name: naila-database
description: Apply NaiLa database standards when working on relevant changes.
---
# Workflow
1. Read relevant architecture/ADR and active approved spec.
2. Shared-schema Prisma models, mandatory organizationId, transaction-local RLS context, parameterized values, migration safety and concurrency tests.
3. Verify relevant acceptance criteria and report actual results.
4. Stop on unresolved decisions or deferred dependencies.
