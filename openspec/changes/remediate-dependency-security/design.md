# Design

- Capture `npm audit --json` as evidence without exposing secrets.
- Map each advisory to its direct dependency path and whether it reaches production runtime.
- Prefer compatible patch/minor updates or scoped overrides.
- Re-run API, database and Backoffice quality gates after any approved remediation.
- Do not use `npm audit fix --force`.

## Advisory classification evidence

| Package path | Advisory IDs | Severity | Exposure | Remediation |
|---|---|---:|---|---|
| `deepmerge-ts` via `prisma` → `@prisma/config` | GHSA-ggr8-5vv4-36mx | High | Prisma configuration/CLI path; not an HTTP request path | Upgrade Prisma major or obtain a compatible override; not approved |
| `effect` via `prisma` → `@prisma/config` | GHSA-38f7-945m-qr2g, GHSA-7589-6fvf | High | Prisma configuration/CLI path; not an HTTP request path | Upgrade Prisma major or compatible upstream patch; not approved |
| `glob` via `@nestjs/cli` | GHSA-3g3m-2fjr-6pw4 | Moderate | Development/build CLI only | Nest CLI major upgrade offered; not approved |
| `minimatch` via `@nestjs/cli` → `glob` | GHSA-g3hv-75wg-m249 | Moderate | Development/build CLI only | Nest CLI major upgrade offered; not approved |
| `postcss` via `next` | GHSA-qx2v-qp2m-jg93, GHSA-g6g5-p6wh-862q, GHSA-fxqj-rqcc-2cmp, GHSA-r28c-9q8g-f849 | Moderate/High | Next build/CSS processing path; no current user-controlled CSS pipeline identified | Next major upgrade offered; no approved non-breaking fix |

These findings do not directly block local organization-onboarding development because onboarding does not invoke attacker-controlled Prisma merge input, Nest CLI glob traversal or user-controlled PostCSS source maps. They remain production-readiness blockers until owner-approved remediation or documented risk acceptance, especially for build tooling and dependency supply-chain posture.
