import { VerificationForm } from "@/features/auth/verification-form";
import { Suspense } from "react";
export default function VerifyEmailPage() {
  return (
    <Suspense
      fallback={
        <main className="auth-page">
          <p>กำลังโหลด…</p>
        </main>
      }
    >
      <VerificationForm />
    </Suspense>
  );
}
