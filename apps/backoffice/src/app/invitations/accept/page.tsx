"use client";

import { useEffect, useState } from "react";
import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button, InlineAlert, LoadingState, toast } from "@naila/ui";
import { CircleX } from "lucide-react";
import { authApi, invitationApi } from "@/features/auth/api";
import { ApiRequestError } from "@/features/auth/errors";
import {
  InvitationCard,
  InvitationLayout,
  OrganizationAvatar,
} from "@/features/invitation/invitation-layout";

type Invitation = {
  organizationName: string;
  employeeEmail: string | null;
  expiresAt: string;
  status: string;
};
function InvitationAcceptContent() {
  const params = useSearchParams();
  const token = params.get("token") ?? "";
  const errorParam = params.get("error");
  const invalidParam = params.get("invalid");
  const router = useRouter();
  const [data, setData] = useState<Invitation | null>(null);
  const [error, setError] = useState<"invalid" | "unavailable" | null>(null);
  const [acceptError, setAcceptError] = useState<string | null>(null);
  const [authenticated, setAuthenticated] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (errorParam === "service_unavailable") {
      setError("unavailable");
      return;
    }
    if (invalidParam === "1") {
      setError("invalid");
      return;
    }
    if (token) {
      window.location.replace(`/api/invitation/continuation?token=${encodeURIComponent(token)}`);
      return;
    }
    void Promise.all([invitationApi.continuation(), authApi.restoreInvitationSession()])
      .then(([result, hasSession]) => {
        if (!result.active || !result.data) setError("invalid");
        else {
          setData(result.data);
          setAuthenticated(hasSession);
        }
      })
      .catch((reason: unknown) =>
        setError(
          reason instanceof ApiRequestError && reason.details.code === "invitation_unavailable"
            ? "invalid"
            : "unavailable",
        ),
      );
  }, [token, errorParam, invalidParam]);
  if (error)
    return (
      <InvitationLayout>
        <section className="invitation-state" aria-labelledby="invitation-error-title">
          <div className="invitation-state-icon" aria-hidden="true">
            <CircleX size={28} strokeWidth={1.8} />
          </div>
          <h1 id="invitation-error-title">
            {error === "invalid" ? "ลิงก์คำเชิญไม่พร้อมใช้งาน" : "ตรวจสอบคำเชิญไม่ได้"}
          </h1>
          <p>
            {error === "invalid"
              ? "ลิงก์นี้อาจหมดอายุ ถูกยกเลิก หรือถูกใช้ไปแล้ว"
              : "ระบบไม่พร้อมใช้งานชั่วคราว กรุณาลองอีกครั้ง"}
          </p>
          <p className="invitation-state-hint">
            ขอให้ผู้ดูแลส่งลิงก์คำเชิญใหม่ หรือกลับไปเข้าสู่ระบบเพื่อดำเนินการต่อ
          </p>
        </section>
      </InvitationLayout>
    );
  if (!data)
    return (
      <InvitationLayout>
        <InvitationCard className="invitation-loading">
          <LoadingState label="กำลังตรวจสอบคำเชิญ…" />
        </InvitationCard>
      </InvitationLayout>
    );
  async function accept() {
    if (!authenticated || busy) return;
    setBusy(true);
    setAcceptError(null);
    try {
      const result = await invitationApi.acceptContinuation();
      toast.success("เชื่อมบัญชีเข้ากับองค์กรสำเร็จ");
      router.replace(`/organizations/${encodeURIComponent(result.organizationId)}`);
    } catch (reason) {
      if (
        reason instanceof ApiRequestError &&
        reason.details.code === "invitation_login_required"
      ) {
        setAuthenticated(false);
      } else {
        setAcceptError(
          reason instanceof ApiRequestError ? reason.message : "ไม่สามารถรับคำเชิญได้ กรุณาลองอีกครั้ง",
        );
      }
    } finally {
      setBusy(false);
    }
  }
  return (
    <InvitationLayout>
      <InvitationCard>
        <div className="invitation-card-header">
          <OrganizationAvatar name={data.organizationName} />
          <div>
            <p className="invitation-eyebrow">คำเชิญเข้าร่วมองค์กร</p>
            <h1>เข้าร่วม {data.organizationName}</h1>
          </div>
        </div>
        <div className="invitation-details">
          <span>อีเมลที่ได้รับเชิญ</span>
          <strong>{data.employeeEmail ?? "ไม่ระบุ"}</strong>
        </div>
        <p className="invitation-copy">ยืนยันการเข้าร่วมพื้นที่ทำงานนี้เพื่อเริ่มใช้งานกับทีมของคุณ</p>
        {acceptError ? <InlineAlert title="รับคำเชิญไม่สำเร็จ" description={acceptError} /> : null}
        <Button
          className="button-primary full-width"
          onClick={authenticated ? accept : () => router.push("/login")}
          disabled={busy || authenticated === null}
          aria-busy={busy}
        >
          {busy ? "กำลังยืนยัน…" : authenticated ? "ยอมรับคำเชิญ" : "เข้าสู่ระบบเพื่อรับคำเชิญ"}
        </Button>
      </InvitationCard>
    </InvitationLayout>
  );
}

export default function InvitationAcceptPage() {
  return (
    <Suspense
      fallback={
        <InvitationLayout>
          <InvitationCard className="invitation-loading">
            <LoadingState label="กำลังโหลด…" />
          </InvitationCard>
        </InvitationLayout>
      }
    >
      <InvitationAcceptContent />
    </Suspense>
  );
}
