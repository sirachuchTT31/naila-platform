import { readFile } from "node:fs/promises";
import { PrismaClient } from "@prisma/client";

const ddlUrl = process.env.NAILA_DDL_DATABASE_URL;
const runtimeUrl = process.env.DATABASE_URL;
if (!ddlUrl || !runtimeUrl) throw new Error("Approved database connections are required");
const ddl = new URL(ddlUrl);
const runtime = new URL(runtimeUrl);
if (ddl.pathname !== "/naila_db" || ddl.username !== "naila_ddl")
  throw new Error("Migration connection must target naila_db as naila_ddl");
if (runtime.pathname !== "/naila_db" || runtime.username !== "naila_runtime")
  throw new Error("Runtime connection must target naila_db as naila_runtime");

const client = new PrismaClient({ datasources: { db: { url: ddlUrl } } });
try {
  const [identity] = await client.$queryRawUnsafe(
    "select current_database() as database, current_user as role, pg_get_userbyid(c.relowner) as employee_owner, c.relrowsecurity as rls, c.relforcerowsecurity as force_rls from pg_class c where c.oid = 'public.employees'::regclass",
  );
  if (
    identity?.database !== "naila_db" ||
    identity?.role !== "naila_ddl" ||
    identity?.employee_owner !== "naila_ddl" ||
    !identity?.rls ||
    !identity?.force_rls
  )
    throw new Error("Database identity, ownership or RLS check failed");
  const [before] = await client.$queryRawUnsafe("select count(*)::int as employees from employees");
  const [roleless] = await client.$queryRawUnsafe(
    "select count(*)::int as total, count(*) filter (where exists (select 1 from employees e join employee_invitations i on i.employee_id = e.id and i.organization_id = e.organization_id and i.status = 'accepted' where e.membership_id = m.id and e.organization_id = m.organization_id))::int as linked_accepted from organization_memberships m where not exists (select 1 from membership_roles mr where mr.membership_id = m.id)",
  );
  const [column] = await client.$queryRawUnsafe(
    "select exists(select 1 from information_schema.columns where table_schema = 'public' and table_name = 'employees' and column_name = 'deleted_at') as present",
  );
  console.log(
    JSON.stringify({
      database: identity.database,
      role: identity.role,
      employeeOwner: identity.employee_owner,
      rls: identity.rls,
      forceRls: identity.force_rls,
      employeesBefore: before.employees,
      rolelessMemberships: roleless.total,
      rolelessWithAcceptedInvitation: roleless.linked_accepted,
      alreadyApplied: column.present,
    }),
  );
  if (!column.present) {
    const sql = await readFile(
      new URL("../migrations/0013_employee_soft_deletion.sql", import.meta.url),
      "utf8",
    );
    await client.$executeRawUnsafe(sql);
  }
  const [after] = await client.$queryRawUnsafe("select count(*)::int as employees from employees");
  if (after.employees !== before.employees)
    throw new Error("Employee row count changed unexpectedly");
  console.log(
    JSON.stringify({
      migration: "0013_employee_soft_deletion",
      employeesAfter: after.employees,
      applied: true,
    }),
  );
} finally {
  await client.$disconnect();
}
