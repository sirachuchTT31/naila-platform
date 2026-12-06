"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ChevronDown, ChevronLeft, ChevronRight, LogOut, Menu, X } from "lucide-react";
import { useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Button, Card, InlineAlert, LoadingState } from "@naila/ui";
import { AuthenticatedRoute, useLogout } from "@/features/auth/session";
import { useOrganizationList } from "@/features/organization/hooks";
import { navigation } from "./navigation";

export function AppShell({
  organizationId,
  children,
}: {
  organizationId: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const logout = useLogout();
  const queryClient = useQueryClient();
  const organizations = useOrganizationList();
  const organization = organizations.data?.find((item) => item.id === organizationId);
  const roleKeys = organization?.roleKeys ?? [];
  const canManage = roleKeys.includes("owner") || roleKeys.includes("hr_admin");
  const administrativeRoute = ["/employees", "/departments"].some((route) =>
    pathname.startsWith(`/organizations/${organizationId}${route}`),
  );
  const crumbs = useMemo(
    () => [{ label: organization?.name ?? "องค์กร", href: `/organizations/${organizationId}` }],
    [organization?.name, organizationId],
  );
  const base = `/organizations/${organizationId}`;
  const menu = (
    <nav className="shell-nav" aria-label="เมนูหลัก">
      {navigation.map((group) => (
        <div className="shell-nav-group" key={group.label}>
          <p className="shell-nav-heading">{group.label}</p>
          {group.items
            .filter((item) => !item.manage || canManage)
            .map((item) => {
              const Icon = item.icon;
              const href = `${base}${item.href}`;
              const active = item.href === "" ? pathname === base : pathname.startsWith(href);
              return item.enabled ? (
                <Link
                  key={item.label}
                  href={href}
                  aria-current={active ? "page" : undefined}
                  onClick={() => setDrawerOpen(false)}
                >
                  <Icon size={18} aria-hidden="true" />
                  <span className="shell-nav-label">{item.label}</span>
                </Link>
              ) : (
                <span className="shell-nav-disabled" key={item.label} title="เร็ว ๆ นี้">
                  <Icon size={18} aria-hidden="true" />
                  <span className="shell-nav-label">{item.label}</span>
                  <small>เร็ว ๆ นี้</small>
                </span>
              );
            })}
        </div>
      ))}
    </nav>
  );
  if (organizations.isPending)
    return (
      <AuthenticatedRoute>
        <LoadingState label="กำลังตรวจสอบสิทธิ์องค์กร…" />
      </AuthenticatedRoute>
    );
  if (organizations.isError)
    return (
      <AuthenticatedRoute>
        <InlineAlert title="ตรวจสอบสิทธิ์องค์กรไม่สำเร็จ" description="กรุณาลองใหม่อีกครั้ง" />
      </AuthenticatedRoute>
    );
  if (!organization)
    return (
      <AuthenticatedRoute>
        <InlineAlert title="ไม่มีสิทธิ์เข้าถึงองค์กรนี้" description="กรุณาเลือกองค์กรที่คุณเป็นสมาชิก" />
      </AuthenticatedRoute>
    );
  if (administrativeRoute && !canManage)
    return (
      <AuthenticatedRoute>
        <InlineAlert
          title="ไม่มีสิทธิ์จัดการข้อมูล"
          description="บัญชีนี้ไม่มีสิทธิ์จัดการพนักงานหรือแผนกในองค์กรที่เลือก"
        />
      </AuthenticatedRoute>
    );
  return (
    <AuthenticatedRoute>
      <div className={`app-shell${collapsed ? " is-collapsed" : ""}`}>
        {drawerOpen ? (
          <button
            className="shell-overlay"
            aria-label="ปิดเมนู"
            onClick={() => setDrawerOpen(false)}
          />
        ) : null}
        <aside className={`shell-sidebar${drawerOpen ? " is-open" : ""}`} aria-label="แถบเมนู">
          <div className="shell-brand">
            <span className="brand-mark">N</span>
            <span className="shell-brand-label">NaiLa</span>
          </div>
          <div className="shell-mobile-close">
            <Button aria-label="ปิดเมนู" onClick={() => setDrawerOpen(false)}>
              <X size={18} />
            </Button>
          </div>
          {menu}
          <button
            className="shell-collapse"
            aria-label={collapsed ? "ขยายเมนู" : "ย่อเมนู"}
            onClick={() => setCollapsed(!collapsed)}
          >
            {collapsed ? (
              <ChevronRight size={18} />
            ) : (
              <>
                <ChevronLeft size={18} />
                <span>ย่อเมนู</span>
              </>
            )}
          </button>
        </aside>
        <div className="shell-main">
          <header className="shell-topbar">
            <Button
              className="shell-menu-button"
              aria-label="เปิดเมนู"
              onClick={() => setDrawerOpen(true)}
            >
              <Menu size={20} />
            </Button>
            <nav className="shell-breadcrumbs" aria-label="เส้นทาง">
              <Link href="/organizations">องค์กร</Link>
              {crumbs.map((crumb) => (
                <span key={crumb.href}>
                  <ChevronRight size={14} aria-hidden="true" />
                  <Link href={crumb.href}>{crumb.label}</Link>
                </span>
              ))}
            </nav>
            <div className="shell-actions">
              <label className="shell-switcher">
                <span className="sr-only">เลือกองค์กร</span>
                <select
                  value={organizationId}
                  onChange={(event) => {
                    for (const key of [
                      "organizations",
                      "organization",
                      "employees",
                      "departments",
                      "invitations",
                    ]) {
                      queryClient.removeQueries({ queryKey: [key] });
                    }
                    router.push(`/organizations/${event.target.value}`);
                  }}
                  aria-label="เลือกองค์กร"
                >
                  {organizations.data?.map((item) => (
                    <option value={item.id} key={item.id}>
                      {item.name}
                    </option>
                  ))}
                </select>
                <ChevronDown size={16} aria-hidden="true" />
              </label>
              <Link className="button button-secondary" href="/onboarding/organization">
                สร้างองค์กร
              </Link>
              <div className="shell-account">
                <button
                  className="shell-avatar"
                  aria-label="เมนูบัญชี"
                  aria-expanded={accountOpen}
                  onClick={() => setAccountOpen(!accountOpen)}
                >
                  N
                </button>
                {accountOpen ? (
                  <Card className="shell-account-menu">
                    <p className="muted">
                      {roleKeys.includes("owner")
                        ? "เจ้าขององค์กร"
                        : roleKeys.includes("hr_admin")
                          ? "ผู้ดูแลระบบ"
                          : roleKeys.includes("employee")
                            ? "พนักงาน"
                            : "สมาชิกองค์กร"}
                    </p>
                    <button onClick={() => logout.mutate()} disabled={logout.isPending}>
                      <LogOut size={16} /> ออกจากระบบ
                    </button>
                  </Card>
                ) : null}
              </div>
            </div>
          </header>
          <div className="shell-content">{children}</div>
        </div>
      </div>
    </AuthenticatedRoute>
  );
}
