# Authentication password policy

The approved NaiLa email/password policy is **10–128 characters**. The API DTOs, service validation, Backoffice registration/reset forms and user-facing validation messages must use the same bounds. Passwords remain hashed with Argon2id; this length change does not alter hashing or session security requirements.
