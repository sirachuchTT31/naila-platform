export const AUTH_POLICY = {
  passwordMinLength: 15,
  passwordMaxLength: 128,
  accessTokenLifetimeSeconds: 15 * 60,
  sessionIdleTimeoutMs: 24 * 60 * 60 * 1000,
  sessionAbsoluteLifetimeMs: 7 * 24 * 60 * 60 * 1000,
  emailVerificationLifetimeMs: 24 * 60 * 60 * 1000,
  passwordResetLifetimeMs: 15 * 60 * 1000,
} as const;

export function requireAuthConfig(): { jwtSecret: Uint8Array; isProduction: boolean } {
  const secret = process.env.AUTH_JWT_SECRET;
  const isProduction = process.env.NODE_ENV === "production";
  if (!secret || secret.length < 32) throw new Error("AUTH_JWT_SECRET must be at least 32 characters");
  if (isProduction && process.env.AUTH_EMAIL_PROVIDER === "development") throw new Error("development email provider is not allowed in production");
  return { jwtSecret: new TextEncoder().encode(secret), isProduction };
}

export function validatePassword(password: string): void {
  if (password.length < AUTH_POLICY.passwordMinLength || password.length > AUTH_POLICY.passwordMaxLength) {
    throw new Error("password must be between 15 and 128 characters");
  }
}

export function normalizeEmail(email: string): string {
  const normalized = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) throw new Error("invalid email address");
  return normalized;
}
