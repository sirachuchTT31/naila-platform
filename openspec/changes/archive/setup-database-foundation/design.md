# Design record: setup-database-foundation

Global identity/authentication/access metadata is modeled by Prisma. Departments, employees, invitations and audit logs are tenant templates. Runtime uses least privilege and the centralized adapter; DDL/admin credentials remain outside application runtime. Shared runtime permissions do not provide database-enforced tenant isolation.
