import Link from "next/link";
import { Check } from "lucide-react";
import { InvitationCard, InvitationLayout } from "@/features/invitation/invitation-layout";
export default function InvitationAcceptedPage() {
  return (
    <InvitationLayout>
      <InvitationCard className="invitation-state invitation-success">
        <div className="invitation-state-icon invitation-success-icon" aria-hidden="true">
          <Check size={28} strokeWidth={2} />
        </div>
        <h1>เข้าร่วมองค์กรสำเร็จ</h1>
        <p>บัญชีของคุณเชื่อมกับองค์กรแล้ว</p>
        <Link className="ui-button" href="/">
          ไปยังหน้าหลัก
        </Link>
      </InvitationCard>
    </InvitationLayout>
  );
}
