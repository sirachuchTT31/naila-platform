import { describe, expect, it, vi } from "vitest";
import { Prisma, type PrismaClient } from "@prisma/client";
import { AuthService } from "./auth.service";
import { otpDigest } from "./otp";
import { MockEmailProvider } from "../email/email.providers";
import { createHash } from "node:crypto";

describe("OTP verification transaction", () => {
  it("preserves one-time legacy verification link consumption", async () => {
    const raw = "legacy-link-token";
    const record = { id: "legacy", userId: "user" };
    const tx = {
      authVerificationToken: { updateMany: vi.fn(async () => ({ count: 1 })) },
      userIdentity: { updateMany: vi.fn() },
    };
    const db = {
      authVerificationToken: { findFirst: vi.fn(async () => record) },
      $transaction: vi.fn(async (callback: (value: typeof tx) => Promise<unknown>) => callback(tx)),
      authSecurityEvent: { create: vi.fn() },
    } as unknown as PrismaClient;
    await new AuthService(db, new MockEmailProvider() as never).verifyEmail(raw);
    expect(
      (db.authVerificationToken.findFirst as ReturnType<typeof vi.fn>).mock.calls[0]?.[0],
    ).toMatchObject({
      where: {
        tokenHash: createHash("sha256").update(raw).digest("hex"),
        lastSentAt: null,
        consumedAt: null,
      },
    });
    expect(tx.authVerificationToken.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ id: "legacy", consumedAt: null }),
      }),
    );
    expect(tx.userIdentity.updateMany).toHaveBeenCalledTimes(1);
  });
  it("never emails a registration OTP when registration fails to commit", async () => {
    process.env.AUTH_OTP_SECRET = "test-only-secret-with-at-least-32-bytes";
    const send = vi.fn();
    const db = {
      userIdentity: { findUnique: vi.fn(async () => null) },
      $transaction: vi.fn().mockRejectedValue(new Error("registration failed")),
    } as unknown as PrismaClient;
    await expect(
      new AuthService(db, { send } as never).register("person@example.com", "valid-password-123"),
    ).rejects.toThrow("registration failed");
    expect(send).not.toHaveBeenCalled();
  });
  it("keeps the committed registration recoverable after SMTP failure", async () => {
    process.env.AUTH_OTP_SECRET = "test-only-secret-with-at-least-32-bytes";
    let committed = false;
    const send = vi.fn(async () => {
      expect(committed).toBe(true);
      throw new Error("smtp unavailable");
    });
    const tx = {
      user: { create: vi.fn(async () => ({ id: "user" })) },
      userIdentity: { create: vi.fn() },
      userCredential: { create: vi.fn() },
      authVerificationToken: { create: vi.fn() },
      authSecurityEvent: { create: vi.fn() },
    };
    const db = {
      userIdentity: { findUnique: vi.fn(async () => null) },
      $transaction: vi.fn(async (callback: (value: typeof tx) => Promise<unknown>) => {
        await callback(tx);
        committed = true;
      }),
    } as unknown as PrismaClient;
    await expect(
      new AuthService(db, { send } as never).register("person@example.com", "valid-password-123"),
    ).resolves.toBeUndefined();
    expect(tx.authVerificationToken.create).toHaveBeenCalledTimes(1);
    expect(send).toHaveBeenCalledTimes(1);
  });
  it("sends a new registration OTP only after commit", async () => {
    process.env.AUTH_OTP_SECRET = "test-only-secret-with-at-least-32-bytes";
    let committed = false;
    const send = vi.fn(async () => {
      expect(committed).toBe(true);
    });
    const tx = {
      user: { create: vi.fn(async () => ({ id: "new" })) },
      userIdentity: { create: vi.fn() },
      userCredential: { create: vi.fn() },
      authVerificationToken: { create: vi.fn() },
      authSecurityEvent: { create: vi.fn() },
    };
    const db = {
      userIdentity: { findUnique: vi.fn(async () => null) },
      $transaction: vi.fn(async (callback: (value: typeof tx) => Promise<unknown>) => {
        await callback(tx);
        committed = true;
      }),
    } as unknown as PrismaClient;
    await new AuthService(db, { send } as never).register(
      "person@example.com",
      "valid-password-123",
    );
    expect(tx.userCredential.create).toHaveBeenCalledTimes(1);
    expect(tx.authVerificationToken.create).toHaveBeenCalledTimes(1);
    expect(send).toHaveBeenCalledWith(
      expect.objectContaining({ to: "person@example.com", purpose: "verification" }),
    );
  });
  it("recovers from a concurrent registration uniqueness race without overwriting credentials", async () => {
    process.env.AUTH_OTP_SECRET = "test-only-secret-with-at-least-32-bytes";
    const send = vi.fn();
    const identity = { userId: "existing", verifiedAt: new Date(0) };
    const tx = {
      $queryRaw: vi.fn(),
      authVerificationToken: {
        findMany: vi.fn(async () => [
          { lastSentAt: new Date(), failedAttempts: 0, resendCount: 0 },
        ]),
        updateMany: vi.fn(),
        create: vi.fn(),
      },
    };
    const race = new Prisma.PrismaClientKnownRequestError("unique constraint", {
      code: "P2002",
      clientVersion: "6.19.0",
    });
    const db = {
      userIdentity: { findUnique: vi.fn().mockResolvedValueOnce(null).mockResolvedValue(identity) },
      $transaction: vi
        .fn()
        .mockRejectedValueOnce(race)
        .mockImplementation(async (callback: (value: typeof tx) => Promise<unknown>) =>
          callback(tx),
        ),
    } as unknown as PrismaClient;
    await expect(
      new AuthService(db, { send } as never).register(
        "person@example.com",
        "different-password-123",
      ),
    ).resolves.toBeUndefined();
    expect(tx.authVerificationToken.create).not.toHaveBeenCalled();
    expect(send).not.toHaveBeenCalled();
  });
  it("does not disclose an existing unverified account when SMTP fails", async () => {
    process.env.AUTH_OTP_SECRET = "test-only-secret-with-at-least-32-bytes";
    const send = vi.fn().mockRejectedValue(new Error("smtp unavailable"));
    const tx = {
      $queryRaw: vi.fn(),
      authVerificationToken: {
        findMany: vi.fn(async () => []),
        updateMany: vi.fn(),
        create: vi.fn(),
      },
    };
    const db = {
      userIdentity: {
        findUnique: vi.fn(async () => ({ userId: "existing", verifiedAt: new Date(0) })),
      },
      $transaction: vi.fn(async (callback: (value: typeof tx) => Promise<unknown>) => callback(tx)),
    } as unknown as PrismaClient;
    await expect(
      new AuthService(db, { send } as never).register(
        "person@example.com",
        "different-password-123",
      ),
    ).resolves.toBeUndefined();
    expect(tx.authVerificationToken.create).toHaveBeenCalledTimes(1);
    expect(send).toHaveBeenCalledTimes(1);
  });
  it("recovers an unverified account without replacing its password or creating a user", async () => {
    process.env.AUTH_OTP_SECRET = "test-only-secret-with-at-least-32-bytes";
    const send = vi.fn();
    const tx = {
      $queryRaw: vi.fn(),
      authVerificationToken: {
        findMany: vi.fn(async () => []),
        updateMany: vi.fn(),
        create: vi.fn(),
      },
    };
    const dbState = {
      user: { create: vi.fn(), update: vi.fn() },
      userCredential: { create: vi.fn(), update: vi.fn() },
      userIdentity: {
        findUnique: vi.fn(async () => ({ userId: "existing", verifiedAt: new Date(0) })),
      },
      $transaction: vi.fn(async (callback: (value: typeof tx) => Promise<unknown>) => callback(tx)),
      authSecurityEvent: { create: vi.fn() },
    };
    const db = dbState as unknown as PrismaClient;
    await new AuthService(db, { send } as never).register(
      "person@example.com",
      "different-password-123",
    );
    expect(tx.authVerificationToken.create).toHaveBeenCalledTimes(1);
    expect(tx.authVerificationToken.updateMany).toHaveBeenCalledTimes(1);
    expect(send).toHaveBeenCalledTimes(1);
    expect(dbState.user.create).not.toHaveBeenCalled();
    expect(dbState.user.update).not.toHaveBeenCalled();
    expect(dbState.userCredential.create).not.toHaveBeenCalled();
    expect(dbState.userCredential.update).not.toHaveBeenCalled();
  });
  it("returns the same result for verified accounts and cooldown without sending", async () => {
    process.env.AUTH_OTP_SECRET = "test-only-secret-with-at-least-32-bytes";
    const send = vi.fn();
    const tx = {
      $queryRaw: vi.fn(),
      authVerificationToken: {
        findMany: vi.fn(async () => [
          { lastSentAt: new Date(), failedAttempts: 0, resendCount: 0 },
        ]),
        updateMany: vi.fn(),
        create: vi.fn(),
      },
    };
    const identity = { userId: "existing", verifiedAt: new Date() };
    const db = {
      userIdentity: { findUnique: vi.fn(async () => identity) },
      $transaction: vi.fn(async (callback: (value: typeof tx) => Promise<unknown>) => callback(tx)),
    } as unknown as PrismaClient;
    const service = new AuthService(db, { send } as never);
    await expect(
      service.register("person@example.com", "different-password-123"),
    ).resolves.toBeUndefined();
    expect(db.$transaction).not.toHaveBeenCalled();
    identity.verifiedAt = new Date(0);
    await expect(
      service.register("person@example.com", "different-password-123"),
    ).resolves.toBeUndefined();
    expect(tx.authVerificationToken.create).not.toHaveBeenCalled();
    expect(send).not.toHaveBeenCalled();
  });
  it("blocks verification after five failures across OTP challenges", async () => {
    process.env.AUTH_OTP_SECRET = "test-only-secret-with-at-least-32-bytes";
    const current = {
      id: "new",
      userId: "user",
      tokenHash: otpDigest("user", "new", "012345"),
      lastSentAt: new Date(),
      expiresAt: new Date(Date.now() + 60_000),
      failedAttempts: 0,
    };
    const tx = {
      $queryRaw: vi.fn(),
      authVerificationToken: {
        findMany: vi.fn(async () => [
          { failedAttempts: 4 },
          { failedAttempts: current.failedAttempts },
        ]),
        findFirst: vi.fn(async () => current),
        update: vi.fn(async () => {
          current.failedAttempts += 1;
        }),
      },
      userIdentity: { updateMany: vi.fn() },
    };
    const db = {
      userIdentity: { findUnique: vi.fn(async () => ({ userId: "user" })) },
      $transaction: vi.fn(async (callback: (value: typeof tx) => Promise<unknown>) => callback(tx)),
    } as unknown as PrismaClient;
    const service = new AuthService(db, new MockEmailProvider() as never);
    await expect(service.verifyEmail("999999", "person@example.com")).rejects.toMatchObject({
      code: "invalid_or_expired_otp",
    });
    expect(current.failedAttempts).toBe(1);
    await expect(service.verifyEmail("012345", "person@example.com")).rejects.toMatchObject({
      code: "invalid_or_expired_otp",
    });
    expect(tx.userIdentity.updateMany).not.toHaveBeenCalled();
    expect(tx.authVerificationToken.update).toHaveBeenCalledTimes(1);
  });
  it("persists the challenge before SMTP and reports delivery failure without consuming it", async () => {
    process.env.AUTH_OTP_SECRET = "test-only-secret-with-at-least-32-bytes";
    const send = vi.fn().mockRejectedValue(new Error("smtp unavailable"));
    const tx = {
      $queryRaw: vi.fn(),
      authVerificationToken: {
        findMany: vi.fn(async () => []),
        updateMany: vi.fn(),
        create: vi.fn(),
      },
    };
    let committed = false;
    send.mockImplementation(async () => {
      expect(committed).toBe(true);
      throw new Error("smtp unavailable");
    });
    const db = {
      userIdentity: {
        findUnique: vi.fn(async () => ({ userId: "user", verifiedAt: new Date(0) })),
      },
      $transaction: vi.fn(async (callback: (value: typeof tx) => Promise<unknown>) => {
        const result = await callback(tx);
        committed = true;
        return result;
      }),
    } as unknown as PrismaClient;
    await expect(
      new AuthService(db, { send } as never).resendVerification("person@example.com"),
    ).rejects.toMatchObject({ code: "email_delivery_failed", status: 503 });
    expect(tx.authVerificationToken.updateMany).toHaveBeenCalledTimes(1);
    expect(tx.authVerificationToken.create).toHaveBeenCalledTimes(1);
    expect(send).toHaveBeenCalledTimes(1);
  });
  it("does not send when issuance transaction fails", async () => {
    process.env.AUTH_OTP_SECRET = "test-only-secret-with-at-least-32-bytes";
    const send = vi.fn();
    const db = {
      userIdentity: {
        findUnique: vi.fn(async () => ({ userId: "user", verifiedAt: new Date(0) })),
      },
      $transaction: vi.fn().mockRejectedValue(new Error("transaction failed")),
    } as unknown as PrismaClient;
    await expect(
      new AuthService(db, { send } as never).resendVerification("person@example.com"),
    ).rejects.toThrow("transaction failed");
    expect(send).not.toHaveBeenCalled();
  });
  it("sends only after successful resend commit", async () => {
    process.env.AUTH_OTP_SECRET = "test-only-secret-with-at-least-32-bytes";
    let committed = false;
    const send = vi.fn(async () => {
      expect(committed).toBe(true);
    });
    const tx = {
      $queryRaw: vi.fn(),
      authVerificationToken: {
        findMany: vi.fn(async () => []),
        updateMany: vi.fn(),
        create: vi.fn(),
      },
    };
    const db = {
      userIdentity: {
        findUnique: vi.fn(async () => ({ userId: "user", verifiedAt: new Date(0) })),
      },
      $transaction: vi.fn(async (callback: (value: typeof tx) => Promise<unknown>) => {
        const result = await callback(tx);
        committed = true;
        return result;
      }),
      authSecurityEvent: { create: vi.fn() },
    } as unknown as PrismaClient;
    await new AuthService(db, { send } as never).resendVerification("person@example.com");
    expect(send).toHaveBeenCalledTimes(1);
    expect(tx.authVerificationToken.create).toHaveBeenCalledTimes(1);
  });
  it("enforces resend cooldown and aggregate attempt limits", async () => {
    process.env.AUTH_OTP_SECRET = "test-only-secret-with-at-least-32-bytes";
    const send = vi.fn();
    const recent = [{ lastSentAt: new Date(), failedAttempts: 0, resendCount: 0 }];
    const tx = {
      $queryRaw: vi.fn(),
      authVerificationToken: {
        findMany: vi.fn(async () => recent),
        updateMany: vi.fn(),
        create: vi.fn(),
      },
    };
    const db = {
      userIdentity: {
        findUnique: vi.fn(async () => ({ userId: "user", verifiedAt: new Date(0) })),
      },
      $transaction: vi.fn(async (callback: (value: typeof tx) => Promise<unknown>) => callback(tx)),
    } as unknown as PrismaClient;
    const service = new AuthService(db, { send } as never);
    await service.resendVerification("person@example.com");
    expect(send).not.toHaveBeenCalled();
    recent[0]!.lastSentAt = new Date(Date.now() - 61_000);
    recent[0]!.failedAttempts = 5;
    await service.resendVerification("person@example.com");
    expect(send).not.toHaveBeenCalled();
    expect(tx.authVerificationToken.create).not.toHaveBeenCalled();
    recent[0]!.failedAttempts = 0;
    recent[0]!.resendCount = 5;
    await service.resendVerification("person@example.com");
    expect(send).not.toHaveBeenCalled();
    expect(tx.authVerificationToken.create).not.toHaveBeenCalled();
  });
  it("commits failed attempts and consumes a valid code once", async () => {
    process.env.AUTH_OTP_SECRET = "test-only-secret-with-at-least-32-bytes";
    const code = "012345";
    const row = {
      id: "challenge",
      userId: "user",
      tokenHash: otpDigest("user", "challenge", code),
      lastSentAt: new Date(),
      expiresAt: new Date(Date.now() + 60_000),
      failedAttempts: 0,
      consumedAt: null as Date | null,
      invalidatedAt: null,
    };
    const identity = { userId: "user" };
    const tx = {
      $queryRaw: vi.fn(),
      authVerificationToken: {
        findMany: vi.fn(async () => [{ failedAttempts: row.failedAttempts }]),
        findFirst: vi.fn(async () => (row.consumedAt ? null : row)),
        update: vi.fn(
          async ({
            data,
          }: {
            data: { failedAttempts?: { increment: number }; consumedAt?: Date };
          }) => {
            if (data.failedAttempts) row.failedAttempts += data.failedAttempts.increment;
            if (data.consumedAt) row.consumedAt = data.consumedAt;
          },
        ),
      },
      userIdentity: { updateMany: vi.fn() },
    };
    const db = {
      userIdentity: { findUnique: vi.fn(async () => identity) },
      $transaction: vi.fn(async (callback: (value: typeof tx) => Promise<unknown>) => callback(tx)),
      authSecurityEvent: { create: vi.fn() },
    } as unknown as PrismaClient;
    const service = new AuthService(db, new MockEmailProvider() as never);
    await expect(service.verifyEmail("999999", "person@example.com")).rejects.toMatchObject({
      code: "invalid_or_expired_otp",
    });
    expect(row.failedAttempts).toBe(1);
    await service.verifyEmail(code, "person@example.com");
    expect(row.consumedAt).toBeInstanceOf(Date);
    expect(tx.userIdentity.updateMany).toHaveBeenCalledTimes(1);
    await expect(service.verifyEmail(code, "person@example.com")).rejects.toMatchObject({
      code: "invalid_or_expired_otp",
    });
  });
  it("rejects an expired code before consumption", async () => {
    process.env.AUTH_OTP_SECRET = "test-only-secret-with-at-least-32-bytes";
    const row = {
      id: "old",
      userId: "user",
      tokenHash: otpDigest("user", "old", "000001"),
      lastSentAt: new Date(),
      expiresAt: new Date(Date.now() - 1),
      failedAttempts: 0,
    };
    const tx = {
      $queryRaw: vi.fn(),
      authVerificationToken: {
        findMany: vi.fn(async () => [{ failedAttempts: 0 }]),
        findFirst: vi.fn(async () => row),
        update: vi.fn(),
      },
      userIdentity: { updateMany: vi.fn() },
    };
    const db = {
      userIdentity: { findUnique: vi.fn(async () => ({ userId: "user" })) },
      $transaction: vi.fn(async (callback: (value: typeof tx) => Promise<unknown>) => callback(tx)),
    } as unknown as PrismaClient;
    await expect(
      new AuthService(db, new MockEmailProvider() as never).verifyEmail(
        "000001",
        "person@example.com",
      ),
    ).rejects.toMatchObject({ code: "invalid_or_expired_otp" });
    expect(tx.authVerificationToken.update).not.toHaveBeenCalled();
  });
});
