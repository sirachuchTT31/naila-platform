"use client";

import { AuthQueryProvider } from "@/features/auth/query-provider";
import { AuthSessionFeedback } from "@/features/auth/session";
import { FeedbackProvider } from "@naila/ui";

export function Providers({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <FeedbackProvider>
      <AuthQueryProvider>
        <AuthSessionFeedback />
        {children}
      </AuthQueryProvider>
    </FeedbackProvider>
  );
}
