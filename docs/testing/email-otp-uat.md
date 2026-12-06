# Email OTP manual UAT

Use an owner-approved mailbox and the local `naila_db` development environment. Confirm `EMAIL_PROVIDER=smtp`, valid Gmail SMTP credentials, a server-only `AUTH_OTP_SECRET`, and `NEXT_PUBLIC_API_URL` pointing to the intended NestJS API in ignored root `.env`. Start the API and Backoffice using their npm workspace development scripts. Next.js development loads the root `.env`; production builds require `NEXT_PUBLIC_API_URL` injected at build time. Do not print secrets or OTPs in logs.

1. Register a fresh email address in Backoffice. Confirm the registration response is accepted and the mailbox receives a six-digit code within the expected delivery window. A server acceptance response does not prove inbox delivery.
2. Open the verification page. Confirm the email is disabled, paste a code with a leading zero if available, and submit explicitly. Check that the app redirects to login. Log in, then confirm organization onboarding is available to a user without memberships.
3. Request another code before 60 seconds and confirm no new email is sent. After 60 seconds, resend. Confirm the prior code fails, the current code succeeds once, and replay fails.
4. Submit five wrong codes for one challenge. Confirm the challenge locks and resend cannot reset the aggregate limit within one hour. Verify expiry after five minutes with a separate fresh account.
5. Simulate SMTP failure in an isolated local process with an approved nonsecret configuration change. Confirm a safe delivery error appears, the account remains unverified and can request a new code after the 60-second cooldown; do not change production settings. If emails arrive out of order, use the most recently requested code or request another.
6. Confirm password-reset and employee invitation emails remain links. Confirm a legacy verification link requires an explicit submit and works only while unexpired.

Database-backed concurrent verification and SMTP inbox acceptance remain manual until an isolated, authorized test database is available. Never use destructive fixtures in `naila_db`.
