# Design: poc-line-integration

- NestJS owns LINE verification, routing, idempotency and fail-closed configuration.
- The official LINE Node SDK is isolated behind a gateway.
- Raw webhook bytes are verified with HMAC-SHA256 before routing.
- LIFF initializes through the official SDK; production identity verification remains server-side through the API.
- Tenant access remains behind the validated database adapter; this POC uses mock fixtures only.
- The existing design-system styling is reused; deferred apps and business modules remain untouched.
