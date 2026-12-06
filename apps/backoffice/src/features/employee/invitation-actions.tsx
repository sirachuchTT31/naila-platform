"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button, ConfirmationDialog, InlineAlert, Input, toast } from "@naila/ui";
import { invitationApi } from "@/features/auth/api";

type Props = {
  organizationId: string;
  employee: {
    id: string;
    employeeCode: string;
    displayName: string | null;
    firstName: string | null;
    lastName: string | null;
    membershipId?: string | null;
    invitationStatus?: string | null;
    invitationId?: string | null;
    invitationExpiresAt?: string | null;
  };
};
const labels: Record<string, string> = {
  accepted: "เชื่อมบัญชีแล้ว",
  pending: "รอตอบรับ",
  expired: "ลิงก์หมดอายุ",
  revoked: "ยกเลิกแล้ว",
};

export function InvitationActions({ organizationId, employee }: Props) {
  const client = useQueryClient();
  const [dialog, setDialog] = useState<"create" | "regenerate" | "revoke" | null>(null);
  const [link, setLink] = useState<string | null>(null);
  const status = employee.membershipId ? "accepted" : (employee.invitationStatus ?? null);
  const mutation = useMutation({
    mutationFn: async () => {
      if (dialog === "revoke" && employee.invitationId)
        return invitationApi.revoke(organizationId, employee.invitationId);
      if (dialog === "regenerate") return invitationApi.regenerate(organizationId, employee.id);
      return invitationApi.create(organizationId, employee.id);
    },
    onSuccess: (result: unknown) => {
      const value = result as { invitationUrl?: string };
      setLink(value.invitationUrl ?? null);
      setDialog(null);
      client.invalidateQueries({ queryKey: ["employees", organizationId] });
      client.invalidateQueries({ queryKey: ["invitation", organizationId, employee.id] });
      toast.success(dialog === "revoke" ? "ยกเลิกคำเชิญแล้ว" : "สร้างลิงก์คำเชิญแล้ว");
    },
  });
  const name =
    employee.displayName ||
    [employee.firstName, employee.lastName].filter(Boolean).join(" ") ||
    employee.employeeCode;
  return (
    <div className="department-actions">
      <span className="badge">{labels[status ?? ""] ?? "ยังไม่เชื่อมบัญชี"}</span>
      {status !== "accepted" ? (
        <Button
          className="button-secondary"
          onClick={() => setDialog(status === "pending" ? "regenerate" : "create")}
          disabled={mutation.isPending}
        >
          {status === "pending" ? "สร้างลิงก์ใหม่" : "เชิญพนักงาน"}
        </Button>
      ) : null}
      {status === "pending" && employee.invitationId ? (
        <Button
          className="button-secondary"
          onClick={() => setDialog("revoke")}
          disabled={mutation.isPending}
        >
          ยกเลิกคำเชิญ
        </Button>
      ) : null}
      <ConfirmationDialog
        open={dialog !== null}
        title={
          dialog === "revoke"
            ? "ยกเลิกคำเชิญพนักงานหรือไม่"
            : dialog === "regenerate"
              ? "สร้างลิงก์คำเชิญใหม่หรือไม่"
              : "สร้างคำเชิญพนักงานหรือไม่"
        }
        description={`${name} (${employee.employeeCode})`}
        confirmLabel={dialog === "revoke" ? "ยกเลิกคำเชิญ" : "ยืนยัน"}
        onCancel={() => setDialog(null)}
        onConfirm={() => mutation.mutate()}
      />
      {link ? (
        <div className="ui-dialog-backdrop" role="presentation">
          <div
            className="ui-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="invitation-link-title"
          >
            <h2 id="invitation-link-title">ลิงก์คำเชิญ</h2>
            <p>ส่งลิงก์นี้ให้พนักงานโดยตรง ลิงก์จะหมดอายุตามเวลาที่แสดงในระบบ</p>
            <Input
              readOnly
              value={link}
              className="invitation-link-input"
              aria-label="ลิงก์คำเชิญแบบเต็ม"
              onFocus={(event) => event.currentTarget.select()}
            />
            <div className="ui-dialog-actions">
              <Button
                className="button-secondary"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(link);
                    toast.success("คัดลอกลิงก์แล้ว");
                  } catch {
                    toast.error("คัดลอกลิงก์ไม่สำเร็จ");
                  }
                }}
              >
                คัดลอก
              </Button>
              <Button className="button-primary" onClick={() => setLink(null)}>
                ปิด
              </Button>
            </div>
          </div>
        </div>
      ) : null}
      {mutation.isError ? (
        <InlineAlert title="ดำเนินการไม่สำเร็จ" description="กรุณาตรวจสอบสิทธิ์หรือสถานะพนักงาน" />
      ) : null}
    </div>
  );
}
