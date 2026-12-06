import { ResetPasswordForm } from "@/features/auth/reset-form";
import { Suspense } from "react";
export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <main className="auth-page">
          <p>กำลังโหลด…</p>
        </main>
      }
    >
      <ResetPasswordForm />
    </Suspense>
  );
}
