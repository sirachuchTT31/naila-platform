# Design

- Capture `npm audit --json` as evidence without exposing secrets.
- Map each advisory to its direct dependency path and whether it reaches production runtime.
- Prefer compatible patch/minor updates or scoped overrides.
- Re-run API, database and Backoffice quality gates after any approved remediation.
- Do not use `npm audit fix --force`.
