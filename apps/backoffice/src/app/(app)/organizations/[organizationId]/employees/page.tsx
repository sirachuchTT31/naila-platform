import { EmployeePage } from "@/features/employee/employee";

export default async function Page({ params }: { params: Promise<{ organizationId: string }> }) {
  const { organizationId } = await params;
  return <EmployeePage organizationId={organizationId} />;
}
