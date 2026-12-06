"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { ArrowLeft, Lock } from "lucide-react";
import { authApi } from "./api";
import { AuthLayout, Button, Card, Field, InlineAlert, Input, InputOtp, toast } from "@naila/ui";

export function VerificationForm({ resend = false }: { resend?: boolean }) {
  const router = useRouter();
  const params = useSearchParams();
  const [email, setEmail] = useState(params.get("email") ?? "");
  const [otp, setOtp] = useState("");
  const [cooldown, setCooldown] = useState(0);
  const legacyToken = params.get("token");
  useEffect(() => {
    if (cooldown === 0) return;
    const timer = setTimeout(() => setCooldown(cooldown - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);
  const verify = useMutation({
    mutationFn: () => authApi.verify(legacyToken ? { token: legacyToken } : { email, otp }),
    onSuccess: () => {
      toast.success("ยืนยันอีเมลสำเร็จ", { description: "เข้าสู่ระบบเพื่อดำเนินการต่อ" });
      router.replace("/login?verified=1");
    },
  });
  const send = useMutation({
    mutationFn: () => authApi.resend(email),
    onSuccess: () => {
      setCooldown(60);
      toast.info("หากอีเมลนี้รอยืนยัน เราจะส่งรหัสใหม่ให้");
    },
  });
  const error = verify.error ?? send.error;
  const emailLocked = !resend && !!params.get("email");
  return (
    <AuthLayout>
      <Card className="otp-verification-card">
        <h1 className="auth-title">{resend ? "ส่งรหัสยืนยันอีกครั้ง" : "ยืนยันอีเมล"}</h1>
        <p className="auth-copy">
          {resend ? "กรอกอีเมลเพื่อรับรหัสยืนยันใหม่" : "กรอกรหัสยืนยัน 6 หลักที่ส่งไปยังอีเมลของคุณ"}
        </p>
        {error ? <InlineAlert title="ไม่สามารถดำเนินการได้" description={error.message} /> : null}
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (resend) send.mutate();
            else verify.mutate();
          }}
        >
          <div className="otp-email-field">
            <Field htmlFor="email" label="อีเมล">
              <div className="otp-email-control">
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  disabled={emailLocked}
                  required
                />
                {emailLocked ? (
                  <Lock className="otp-email-lock" size={16} aria-hidden="true" />
                ) : null}
              </div>
            </Field>
          </div>
          {!resend ? (
            <Field htmlFor="otp" label={legacyToken ? "ลิงก์ยืนยันเดิม" : "รหัสยืนยัน 6 หลัก"}>
              {legacyToken ? (
                <p className="otp-helper">กดปุ่มเพื่อยืนยันลิงก์เดิม</p>
              ) : (
                <>
                  <InputOtp id="otp" value={otp} onChange={setOtp} disabled={verify.isPending} />
                  <p className="otp-helper">รหัสนี้มีอายุ 5 นาที และใช้ได้เพียงครั้งเดียว</p>
                </>
              )}
            </Field>
          ) : null}
          <Button
            type="submit"
            disabled={
              verify.isPending || send.isPending || (!resend && !legacyToken && otp.length !== 6)
            }
          >
            {verify.isPending || send.isPending
              ? "กำลังดำเนินการ…"
              : resend
                ? "ส่งรหัสใหม่"
                : "ยืนยันอีเมล"}
          </Button>
        </form>
        {!resend ? (
          <div className="otp-resend-wrap">
            <button
              type="button"
              className="ui-text-button otp-resend-action"
              disabled={!email || cooldown > 0 || send.isPending}
              onClick={() => send.mutate()}
            >
              {cooldown ? `ส่งรหัสอีกครั้งได้ใน ${cooldown} วินาที` : "ไม่ได้รับรหัส? ส่งรหัสอีกครั้ง"}
            </button>
          </div>
        ) : null}
        <div className="links otp-back-link">
          <Link href="/login">
            <ArrowLeft size={16} aria-hidden="true" />
            กลับไปเข้าสู่ระบบ
          </Link>
          <Link href="/forgot-password">ลืมรหัสผ่าน?</Link>
        </div>
      </Card>
    </AuthLayout>
  );
}
