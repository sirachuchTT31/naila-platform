import type { EmailMessage } from "./email.types";

const escapeHtml = (value: string) =>
  value.replace(
    /[&<>"']/g,
    (character) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character] ??
      character,
  );

export function renderEmail(message: EmailMessage, fromName: string) {
  if (message.purpose === "verification") {
    const code = escapeHtml(message.token);
    const brand = escapeHtml(fromName);
    return {
      subject: "รหัสยืนยันอีเมล NaiLa",
      html: `<!doctype html><html lang="th"><body style="margin:0;background:#f1f5f9;font-family:Arial,'Noto Sans Thai',sans-serif;color:#0f172a"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:32px 16px"><tr><td align="center"><table role="presentation" width="100%" style="max-width:560px;background:#ffffff;border:1px solid #e2e8f0;border-radius:12px"><tr><td style="padding:32px"><strong style="color:#334155">${brand}</strong><h1 style="font-size:24px">ยืนยันอีเมลของคุณ</h1><p>กรอกรหัสนี้ในหน้ายืนยันอีเมล</p><p style="font-size:32px;font-weight:700;letter-spacing:8px;color:#334155">${code}</p><p>รหัสมีอายุ 5 นาที ใช้ได้ครั้งเดียว หากขอรหัสใหม่ รหัสก่อนหน้าจะใช้ไม่ได้</p><p>ห้ามส่งต่อรหัสให้ผู้อื่น หากคุณไม่ได้สมัครใช้งาน NaiLa สามารถละเว้นอีเมลนี้ได้</p></td></tr></table></td></tr></table></body></html>`,
      text: `ยืนยันอีเมล NaiLa\n\nรหัสยืนยัน: ${message.token}\nรหัสมีอายุ 5 นาที ใช้ได้ครั้งเดียว หากขอรหัสใหม่ รหัสก่อนหน้าจะใช้ไม่ได้\nห้ามส่งต่อรหัสให้ผู้อื่น\n\nหากคุณไม่ได้สมัครใช้งาน สามารถละเว้นอีเมลนี้ได้`,
    };
  }
  const title =
    message.purpose === "password-reset"
        ? "ตั้งรหัสผ่านใหม่"
        : `คำเชิญเข้าร่วม ${message.organizationName ?? "องค์กร"}`;
  const action =
    message.purpose === "password-reset"
      ? "ตั้งรหัสผ่านใหม่"
      : "เปิดคำเชิญ";
  const rawUrl = message.url ?? "";
  const url = escapeHtml(rawUrl);
  const safeTitle = escapeHtml(title);
  const safeFrom = escapeHtml(fromName);
  const organization = message.organizationName ? escapeHtml(message.organizationName) : "";
  const greeting = message.purpose === "invitation" && organization
    ? `คุณได้รับคำเชิญเข้าร่วม ${organization} บน NaiLa`
    : "ดำเนินการต่อในบัญชี NaiLa ของคุณ";
  const html = `<!doctype html><html lang="th"><head><meta name="color-scheme" content="light"></head><body style="margin:0;background:#f1f5f9;font-family:Arial,'Noto Sans Thai',sans-serif;color:#0f172a"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:32px 16px"><tr><td align="center"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;overflow:hidden"><tr><td style="background:#334155;padding:24px 32px"><div style="font-size:20px;font-weight:700;color:#ffffff">${safeFrom}</div><div style="font-size:12px;color:#cbd5e1;margin-top:4px">พื้นที่ทำงานที่เป็นระเบียบสำหรับทีมของคุณ</div></td></tr><tr><td style="padding:32px"><div style="display:inline-block;background:#ecfdf5;color:#47745a;border-radius:999px;padding:6px 12px;font-size:12px;font-weight:700">NaiLa</div><h1 style="font-size:26px;line-height:1.35;margin:20px 0 12px;color:#0f172a">${safeTitle}</h1><p style="font-size:16px;line-height:1.7;margin:0 0 20px;color:#334155">${greeting}</p><p style="font-size:14px;line-height:1.7;margin:0 0 24px;color:#64748b">กดปุ่มด้านล่างเพื่อดำเนินการต่อ ลิงก์นี้มีอายุจำกัดตามนโยบายความปลอดภัยของระบบ</p><a href="${url}" style="display:block;background:#334155;color:#ffffff;padding:14px 20px;border-radius:8px;text-align:center;text-decoration:none;font-weight:700;font-size:15px">${action}</a><p style="font-size:12px;line-height:1.6;margin:24px 0 0;color:#94a3b8">หากคุณไม่ได้ร้องขออีเมลนี้ ให้เพิกเฉยและอย่าดำเนินการใด ๆ</p><p style="font-size:12px;line-height:1.6;word-break:break-all;margin:16px 0 0;color:#94a3b8">หากปุ่มใช้ไม่ได้ ให้เปิดลิงก์นี้:<br>${url}</p></td></tr></table><p style="font-size:12px;color:#94a3b8;margin:20px 0 0">อีเมลนี้ส่งโดย ${safeFrom}</p></td></tr></table></body></html>`;
  const text = `${title}\n\n${message.purpose === "invitation" && message.organizationName ? `คุณได้รับคำเชิญเข้าร่วม ${message.organizationName} บน NaiLa\n\n` : ""}ดำเนินการต่อที่: ${rawUrl}\n\nหากคุณไม่ได้ร้องขออีเมลนี้ ให้เพิกเฉย`;
  return { subject: title, html, text };
}
