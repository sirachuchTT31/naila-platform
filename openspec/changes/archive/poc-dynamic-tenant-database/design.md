# Design record: poc-dynamic-tenant-database

Prisma models the minimal global registry. A centralized adapter resolves authenticated server-side tenant membership to a registry-issued prefix, validates and quotes identifiers, and parameterizes values. DDL/admin credentials remain outside normal runtime. The shared runtime role does not provide database-enforced tenant isolation.
