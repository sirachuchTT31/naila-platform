"use client";
import { AuthenticatedRoute } from "@/features/auth/session";
import { AuthLayout } from "@naila/ui";
import { OrganizationCreateForm } from "@/features/organization/organization";

export default function OrganizationOnboardingPage() {
  return (
    <AuthenticatedRoute>
      <AuthLayout>
        <OrganizationCreateForm />
      </AuthLayout>
    </AuthenticatedRoute>
  );
}
