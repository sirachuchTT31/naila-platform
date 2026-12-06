# Design

- The repository owns `.env`, `.env.example`, `.env.test` and `.env.test.example`; first-party application/package env files are prohibited.
- `@naila/config` loads explicit files without overriding existing process variables and validates `naila_test` plus approved test roles.
- Production uses runtime injection only and never loads local files.
