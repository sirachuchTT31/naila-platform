# Specifications

- Only active Owner or HR Admin memberships may create, regenerate, revoke, or accept invitations as authorized by the existing role model.
- Invitations expire after seven days by default and are single-use.
- Regeneration revokes the previous pending invitation before issuing a new token.
- Creation and regeneration return an absolute Backoffice invitation URL derived from validated `APP_URL`; the same URL is used in email HTML and plain text. Tokens remain confidential and are not logged.
- Raw tokens never enter logs, database rows, list/detail responses, or normal client state.
- Public validation uses only the opaque token hash; client-supplied organization IDs, prefixes, or table names are not trusted.
- Acceptance requires an authenticated, verified identity. Email-bound invitations require an exact verified email match.
- No-email employees require an approved authorized HR confirmation path; possession of a link is insufficient.
- Employee status, membership status, and invitation status remain separate.
- Invitation email delivery is a planned integration through the centralized NestJS Email module; this change does not own SMTP configuration or provider implementation.
