import { describe, expect, it } from "vitest";
import { normalizeApiError } from "./errors";

describe("invitation business errors", () => {
  it.each([
    [403, "invitation_email_mismatch", "กรุณาเข้าสู่ระบบด้วยอีเมลที่ได้รับคำเชิญ"],
    [401, "email_verification_required", "กรุณายืนยันอีเมลก่อนรับคำเชิญ"],
    [409, "invitation_unavailable", "คำเชิญนี้หมดอายุ ถูกยกเลิก หรือถูกใช้แล้ว"],
  ])("preserves safe NestJS code %s %s", (status, code, message) => {
    expect(
      normalizeApiError(
        { error: { error: "Forbidden", message: code, statusCode: status }, requestId: "req-123" },
        status,
      ),
    ).toMatchObject({ status, code, message, requestId: "req-123" });
  });
});
