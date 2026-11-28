# Environment validation standard

- Runtime configuration MUST be validated at the application boundary.
- Required variables MUST fail closed with names and remediation, never values.
- `.env.example` may contain placeholders only; secrets and real employee data are prohibited.
- CI MUST use dedicated test values or repository secrets and MUST NOT print them.
- Deferred applications do not receive environment configuration until their scope is approved.
