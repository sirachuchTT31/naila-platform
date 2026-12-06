# Proposal: implement-employee-invitation

Implement secure Employee invitation and account linking using the existing authentication, membership, Employee, shared-schema Prisma/RLS, generated-client, feedback and form foundations.

The current `employee_invitations` table is reusable but requires an additive migration before implementation. No migration is applied by this change until owner approval.
