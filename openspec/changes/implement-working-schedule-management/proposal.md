# Proposal: implement-working-schedule-management

Design and implement organization-scoped working schedule management for the Backoffice and NestJS API. The feature supports multiple schedules, one organization default, weekly day/time rules, break periods, employee assignment, active/inactive lifecycle, organization timezone and historical preservation.

This change excludes rotating or overnight shifts, attendance, overtime, payroll and leave calculation implementation. It reuses shared-schema Prisma/RLS, membership authorization, generated OpenAPI client, Backoffice shell, design system and global feedback standards.

No application code or database migration is included until this proposal and the physical schema are approved.
