"use client";

import type { ReactNode } from "react";
import { Card } from "@naila/ui";

export function InvitationLayout({ children }: { children: ReactNode }) {
  return (
    <main className="invitation-page">
      <div className="invitation-brand" aria-label="NaiLa">
        <span className="invitation-brand-mark">N</span>
        <span>NaiLa</span>
      </div>
      {children}
      <p className="invitation-footer">จัดการพื้นที่ทำงานของคุณด้วย NaiLa</p>
    </main>
  );
}

export function InvitationCard({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return <Card className={`invitation-card ${className}`}>{children}</Card>;
}

export function OrganizationAvatar({ name }: { name?: string | null }) {
  const initials = (
    name
      ?.trim()
      .split(/\s+/)
      .map((part) => part[0])
      .join("")
      .slice(0, 2) || "N"
  ).toUpperCase();
  return (
    <div className="invitation-avatar" aria-hidden="true">
      {initials}
    </div>
  );
}
