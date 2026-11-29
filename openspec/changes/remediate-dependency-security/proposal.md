# Change: Remediate Dependency Security

## Scope

Assess and remediate the six currently reported production dependency vulnerabilities without major upgrades, forced audit fixes, schema changes or feature work.

## Findings

- `deepmerge-ts` high severity through `@prisma/config` and Prisma 6.19.0.
- `effect` high severity through `@prisma/config` and Prisma 6.19.0.
- `postcss` high severity through Next.js 15.x.
- One moderate and two additional high findings are present in the full audit graph and require the same lockfile-path review.

## Constraints

Keep Prisma 6.19.0 and Next.js 15.x unless a separate owner-approved compatibility decision permits a major upgrade. Evaluate patch/minor overrides only after runtime and build validation.
