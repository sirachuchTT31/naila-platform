import { AppShell } from "@/features/shell/app-shell";
export default async function OrganizationLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ organizationId: string }>;
}) {
  const { organizationId } = await params;
  return <AppShell organizationId={organizationId}>{children}</AppShell>;
}
