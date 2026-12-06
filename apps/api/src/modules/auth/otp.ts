import { createHmac, randomInt, timingSafeEqual } from "node:crypto";

export const OTP_LIFETIME_MS = 5 * 60_000;
export const OTP_COOLDOWN_MS = 60_000;
export const OTP_HOUR_MS = 60 * 60_000;
export const OTP_MAX_ATTEMPTS = 5;
export const OTP_MAX_RESENDS = 5;

export function otpSecret(): string {
  const secret = process.env.AUTH_OTP_SECRET;
  if (!secret || Buffer.byteLength(secret) < 32)
    throw new Error("AUTH_OTP_SECRET must be at least 32 bytes");
  return secret;
}

export function generateOtp(): string {
  return randomInt(0, 1_000_000).toString().padStart(6, "0");
}

export function otpDigest(userId: string, challengeId: string, code: string): string {
  return createHmac("sha256", otpSecret())
    .update(`${userId}:email_verification:${challengeId}:${code}`)
    .digest("hex");
}

export function otpMatches(expected: string, actual: string): boolean {
  return timingSafeEqual(Buffer.from(expected, "hex"), Buffer.from(actual, "hex"));
}
