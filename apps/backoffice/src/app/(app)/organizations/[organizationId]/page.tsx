import { OrganizationDashboard } from "@/features/organization/organization";
export default async function OrganizationDashboardPage({
  params,
}: {
  params: Promise<{ organizationId: string }>;
}) {
  const { organizationId } = await params;
  return <OrganizationDashboard organizationId={organizationId} />;
}
