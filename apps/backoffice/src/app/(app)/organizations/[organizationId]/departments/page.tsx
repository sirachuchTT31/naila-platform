import { DepartmentPage } from "@/features/department/department";
export default async function DepartmentsPage({
  params,
}: {
  params: Promise<{ organizationId: string }>;
}) {
  const { organizationId } = await params;
  return <DepartmentPage organizationId={organizationId} />;
}
