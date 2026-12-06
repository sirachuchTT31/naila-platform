# Tasks

- [ ] Confirm owner approval for `BE-ADR-012` and this OpenSpec change.
- [x] Add compatible Nodemailer dependency and typed SMTP configuration.
- [x] Implement EmailModule, EmailService, provider interface, SMTP provider and mock provider.
- [x] Implement centralized HTML/plain-text templates and safe `APP_URL` link generation.
- [x] Integrate account verification, resend, password reset and employee invitation triggers.
- [x] Add sanitized delivery failure events and structured logging.
- [x] Verify automated tests use the mock provider and never send real SMTP email.
- [x] Run API typecheck, lint, build, authentication/invitation regressions and Backoffice typecheck, lint and build.
- [ ] Add dedicated provider/configuration/template/failure regression tests and run OpenSpec validation.
- [ ] Execute an authorized Gmail SMTP smoke test with real credentials.
- [ ] Perform owner review before enabling SMTP credentials or sending real email.
