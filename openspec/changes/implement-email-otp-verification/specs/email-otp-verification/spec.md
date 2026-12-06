# Spec Delta

## Purpose

Email OTP verification confirms newly registered NaiLa accounts without exposing verification links or plaintext codes through public APIs.

## ADDED Requirements

### Requirement: Registration OTP delivery
Registration SHALL issue a secure six-digit OTP to the registered email through the backend EmailModule. The email SHALL contain Thai-first HTML and plain text, not a verification link.

#### Scenario: New account registration
- **WHEN** a user registers with a valid email and password
- **THEN** the backend commits the unverified account and OTP challenge before sending the code to that email

#### Scenario: Repeat registration before verification
- **WHEN** a registration uses an email for an existing unverified account
- **THEN** the backend reuses the bounded resend path, leaves the existing credential and account unchanged, and issues another challenge only when cooldown and aggregate limits permit

#### Scenario: Already verified account
- **WHEN** a registration uses an email for an existing verified account
- **THEN** the backend does not create a user or issue an OTP and returns the same public registration response

#### Scenario: Concurrent registration
- **WHEN** another request creates the same email after the initial lookup
- **THEN** the uniqueness conflict resolves through the existing account's verification recovery path without replacing its password

#### Scenario: Email delivery failure
- **WHEN** SMTP delivery fails after the account and challenge commit
- **THEN** the account remains unverified and the user can request another code after the cooldown; the public registration response does not confirm account existence or delivery

### Requirement: One-time OTP verification
The verification endpoint SHALL accept `{ email, otp }` for new registrations. The OTP SHALL be exactly six ASCII digits, including leading zeroes, and expire after five minutes.

#### Scenario: Valid code
- **WHEN** the user submits the current unexpired code for their email
- **THEN** the backend atomically consumes the challenge and verifies the identity once

#### Scenario: Unavailable code
- **WHEN** the submitted code is incorrect, expired, invalidated, consumed or over its attempt limit
- **THEN** verification fails safely without confirming account existence

#### Scenario: Concurrent verification
- **WHEN** concurrent requests submit the same valid code
- **THEN** at most one request consumes the challenge

### Requirement: Bounded resend and attempts
Resend SHALL enforce a 60-second cooldown, at most five resends per email in a rolling hour, and aggregate failed-attempt limits across challenges. Account and IP throttling SHALL remain server-side.

#### Scenario: Resend after cooldown
- **WHEN** an unverified account requests a new code after the cooldown within hourly limits
- **THEN** the backend atomically invalidates prior active OTPs, commits the new challenge and sends it afterward

#### Scenario: Rate limit
- **WHEN** the account exceeds the resend or failed-attempt limit
- **THEN** the backend does not issue another usable challenge

### Requirement: Backoffice verification experience
Backoffice SHALL provide a six-slot numeric OTP control, disabled registered email, resend countdown, loading state and safe inline feedback while preserving invitation continuation.

#### Scenario: Successful verification
- **WHEN** a user enters or pastes the six-digit code, including a leading zero, and submits it
- **THEN** Backoffice verifies through the generated API client and redirects to login without losing invitation context

### Requirement: Existing link-flow compatibility
Password reset and employee invitations SHALL remain link based. Unexpired legacy verification links SHALL require explicit submission and remain single use during the transition.

#### Scenario: Legacy verification link
- **WHEN** a user explicitly submits an unexpired legacy verification link
- **THEN** the backend consumes it once without changing password-reset or invitation behavior
