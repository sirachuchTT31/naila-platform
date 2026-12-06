import { PrismaClient } from "@prisma/client";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is required");
const target = new URL(url);
if (target.pathname !== "/naila_db" || target.username !== "naila_runtime")
  throw new Error("Runtime connection must target naila_db as naila_runtime");
const db = new PrismaClient({ datasources: { db: { url } } });
try {
  const [result] = await db.$queryRawUnsafe(
    "select current_database() as database, current_user as role, row_security_active('employees') as employee_rls, row_security_active('employee_invitations') as invitation_rls, has_schema_privilege(current_user, 'public', 'CREATE') as schema_create, has_table_privilege(current_user, 'employees', 'TRUNCATE') as employee_truncate, has_table_privilege(current_user, 'employees', 'DELETE') as employee_delete, exists(select 1 from information_schema.columns where table_schema = 'public' and table_name = 'employees' and column_name = 'deleted_at') as deleted_column",
  );
  if (
    result?.database !== "naila_db" ||
    result?.role !== "naila_runtime" ||
    !result?.employee_rls ||
    !result?.invitation_rls ||
    result?.schema_create ||
    result?.employee_truncate ||
    !result?.deleted_column
  )
    throw new Error("Runtime identity, tenant RLS, privilege, or schema check failed");
  console.log(JSON.stringify(result));
} finally {
  await db.$disconnect();
}
