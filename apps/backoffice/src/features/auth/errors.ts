export type NormalizedApiError = {
  code: string;
  status?: number;
  message: string;
  fieldErrors: Record<string, string>;
  requestId?: string;
};

const messages: Record<string, string> = {
  invalid_credentials: "อีเมลหรือรหัสผ่านไม่ถูกต้อง",
  invalid_password: "รหัสผ่านต้องมีความยาว 10–128 ตัวอักษร",
  invalid_email: "กรุณากรอกอีเมลที่ถูกต้อง",
  invalid_or_expired_token: "ลิงก์นี้ไม่ถูกต้องหรือหมดอายุแล้ว",
  invalid_or_expired_otp: "รหัสยืนยันไม่ถูกต้องหรือหมดอายุแล้ว",
  email_delivery_failed: "ส่งอีเมลไม่สำเร็จ กรุณาลองส่งรหัสอีกครั้ง",
  invalid_otp: "รหัสยืนยันไม่ถูกต้อง กรุณาลองอีกครั้ง",
  otp_expired: "รหัสยืนยันหมดอายุ กรุณาขอรหัสใหม่",
  otp_attempts_exceeded: "ลองรหัสผิดเกินจำนวนครั้ง กรุณารอสักครู่",
  csrf_invalid: "เซสชันไม่พร้อมใช้งาน กรุณาโหลดหน้าเว็บใหม่แล้วลองอีกครั้ง",
  rate_limited: "มีการทำรายการบ่อยเกินไป กรุณารอสักครู่แล้วลองใหม่",
  session_expired: "เซสชันหมดอายุ กรุณาเข้าสู่ระบบอีกครั้ง",
  invitation_login_required: "กรุณาเข้าสู่ระบบก่อนรับคำเชิญ",
  invitation_context_required: "ไม่พบข้อมูลคำเชิญ กรุณาเปิดลิงก์คำเชิญอีกครั้ง",
  invitation_unavailable: "คำเชิญนี้หมดอายุ ถูกยกเลิก หรือถูกใช้แล้ว",
  invitation_email_mismatch: "กรุณาเข้าสู่ระบบด้วยอีเมลที่ได้รับคำเชิญ",
  employee_self_deletion_forbidden: "ไม่สามารถลบข้อมูลพนักงานของตนเองได้",
  employee_not_found: "ไม่พบพนักงานในองค์กรนี้",
  employee_manage_required: "บัญชีนี้ไม่มีสิทธิ์จัดการพนักงาน",
  organization_manage_required: "บัญชีนี้ไม่มีสิทธิ์จัดการองค์กร",
  employee_membership_invalid: "ข้อมูลสมาชิกของพนักงานไม่ถูกต้อง กรุณาติดต่อผู้ดูแลระบบ",
  membership_not_active: "สมาชิกภาพในองค์กรนี้ไม่พร้อมใช้งาน กรุณาติดต่อผู้ดูแลระบบ",
  employee_membership_protected: "พนักงานนี้มีสิทธิ์พิเศษ กรุณาจัดการบทบาทก่อนลบ",
  employee_membership_shared: "บัญชีนี้เชื่อมกับพนักงานมากกว่าหนึ่งรายการ กรุณาตรวจสอบก่อนลบ",
  email_verification_required: "กรุณายืนยันอีเมลก่อนรับคำเชิญ",
  network_error: "ไม่สามารถเชื่อมต่อระบบได้ กรุณาตรวจสอบเครือข่าย",
  request_failed: "ไม่สามารถดำเนินการได้ กรุณาลองใหม่อีกครั้ง",
  internal_server_error: "ระบบขัดข้องชั่วคราว กรุณาลองใหม่อีกครั้ง",
};

export class ApiRequestError extends Error {
  readonly details: NormalizedApiError;
  constructor(details: NormalizedApiError) {
    super(details.message);
    this.name = "ApiRequestError";
    this.details = details;
  }
}

export function normalizeApiError(
  body: unknown,
  status?: number,
  headerRequestId?: string,
): NormalizedApiError {
  const root = body && typeof body === "object" ? (body as Record<string, unknown>) : {};
  const raw =
    root.error && typeof root.error === "object" ? (root.error as Record<string, unknown>) : root;
  const code =
    typeof raw.error === "string" && raw.error in messages
      ? raw.error
      : typeof raw.code === "string"
        ? raw.code
        : typeof raw.message === "string" && raw.message in messages
          ? raw.message
          : typeof raw.error === "string"
            ? raw.error
            : status === 429
              ? "rate_limited"
              : "request_failed";
  const fieldErrors =
    raw.fields && typeof raw.fields === "object"
      ? (Object.fromEntries(
          Object.entries(raw.fields as Record<string, unknown>).filter(
            ([, value]) => typeof value === "string",
          ),
        ) as Record<string, string>)
      : {};
  return {
    code,
    status,
    message: messages[code] ?? messages.request_failed,
    fieldErrors,
    requestId: typeof root.requestId === "string" ? root.requestId : headerRequestId,
  };
}
