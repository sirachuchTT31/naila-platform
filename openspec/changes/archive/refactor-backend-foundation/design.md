# Design

- `src/app.module.ts` owns root module composition.
- `src/modules/auth` owns the authentication feature module, controller, service, DTOs, email adapter and Passport strategies.
- `src/config` owns environment validation.
- `src/common` owns filters, guards, interceptors and middleware.
- Prisma remains behind the injected authentication service provider.
- Argon2id, session revocation, refresh-token rotation, CSRF, CORS, throttling and tenant isolation are preserved.
