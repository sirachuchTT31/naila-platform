import type { LucideIcon } from "lucide-react";
import {
  BarChart3,
  Building2,
  CalendarDays,
  ClipboardList,
  FileClock,
  FolderKanban,
  Grid2X2,
  Settings,
  Users,
  WalletCards,
} from "lucide-react";

export type NavigationItem = {
  label: string;
  href: string;
  icon: LucideIcon;
  enabled?: boolean;
  manage?: boolean;
};
export const navigation: Array<{ label: string; items: NavigationItem[] }> = [
  { label: "ภาพรวม", items: [{ label: "แดชบอร์ด", href: "", icon: Grid2X2, enabled: true }] },
  {
    label: "การจัดการองค์กร",
    items: [
      { label: "พนักงาน", href: "/employees", icon: Users, enabled: true, manage: true },
      { label: "แผนก", href: "/departments", icon: Building2, enabled: true, manage: true },
      { label: "ตารางเวลาทำงาน", href: "/schedules", icon: CalendarDays },
      { label: "วันหยุดองค์กร", href: "/holidays", icon: FileClock },
    ],
  },
  {
    label: "การจัดการวันลา",
    items: [
      { label: "คำขอลา", href: "/leave-requests", icon: ClipboardList },
      { label: "ปฏิทินวันลา", href: "/leave-calendar", icon: CalendarDays },
      { label: "การอนุมัติ", href: "/approvals", icon: FolderKanban },
      { label: "นโยบายวันลา", href: "/leave-policies", icon: Settings },
      { label: "ยอดวันลา", href: "/leave-balances", icon: WalletCards },
    ],
  },
  {
    label: "ตั้งค่า",
    items: [
      { label: "LINE Integration", href: "/line", icon: BarChart3 },
      { label: "บทบาทและสิทธิ์", href: "/roles", icon: Users },
      { label: "ตั้งค่าองค์กร", href: "/settings", icon: Settings },
    ],
  },
];
