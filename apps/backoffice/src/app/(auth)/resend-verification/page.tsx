import { VerificationForm } from "@/features/auth/verification-form";
import { Suspense } from "react";
export default function ResendVerificationPage() {
  return (
    <Suspense
      fallback={
        <main className="auth-page">
          <p>กำลังโหลด…</p>
        </main>
      }
    >
      <VerificationForm resend />
    </Suspense>
  );
}
