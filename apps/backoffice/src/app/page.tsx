"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useCurrentUser } from "@/features/auth/session";
import { OrganizationSelection } from "@/features/organization/organization";

export default function HomePage() {
  const router = useRouter();
  const user = useCurrentUser();
  useEffect(() => {
    if (user.isError) router.replace("/login");
  }, [router, user.isError]);
  if (user.isPending)
    return (
      <main className="dashboard">
        <p role="status">กำลังตรวจสอบเซสชัน…</p>
      </main>
    );
  if (user.isError || !user.data) return null;
  return (
    <main className="content">
      <OrganizationSelection />
    </main>
  );
}
