# Change: Implement SMTP Email Service

## Why

NaiLa currently has a development-only email adapter. Production authentication and employee onboarding require a centralized server-side email service without coupling business modules to Gmail or Nodemailer.

## Scope

- NestJS Email module and provider interface.
- Nodemailer Gmail SMTP provider using STARTTLS on port 587.
- Mock provider for automated testing.
- Centralized Thai/English templates for verification, resend, password reset and employee invitation.
- Typed environment validation, sanitized logging and delivery failure handling.
- Integration with existing Auth and Employee Invitation use cases without changing token lifecycle or database schema.

## Out of scope

Custom email domains, Resend, SES, queues, workers, outbox, email analytics, frontend email delivery and unrelated authentication redesign.

## Approval gate

This is an implementation proposal only. Do not install Nodemailer, change application code, send real email or modify schemas until approved.
