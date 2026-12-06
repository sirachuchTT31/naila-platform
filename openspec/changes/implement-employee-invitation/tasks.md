# Tasks

- [x] Review and approve the additive invitation lifecycle migration.
- [x] Apply the approved migration to naila_db and naila_test after identity/role verification.
- [x] Implement invitation creation, status, regeneration, revocation, validation, and atomic acceptance.
- [ ] Add invitation audit events, rate limiting, secret redaction, and authorization tests.
- [x] Export OpenAPI and regenerate the typed client.
- [x] Add Backoffice Employee invitation status and authorized actions.
- [x] Add responsive invitation acceptance flow without automatic GET acceptance.
- [x] Repair continuation after OTP: require a restored authenticated session before explicit POST acceptance, retain the encrypted cookie after failed acceptance, preserve safe backend error codes, and reject `Date(0)` unverified identities. Focused Mock tests cover the frontend transport and cookie lifecycle; real invited-account browser acceptance remains open.
- [ ] Run integration, concurrency, rollback, isolation, UI, typecheck, lint, build, and browser gates.
