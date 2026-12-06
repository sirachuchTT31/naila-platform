import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { Prisma, PrismaClient } from "@prisma/client";
import { loadRootEnvironment, required } from "@naila/config";

const mode = process.argv[2] === "test" ? "test" : "development";
loadRootEnvironment(resolve(process.cwd(), "../.."), mode);

const databaseUrl = required(mode === "test" ? "NAILA_TEST_DDL_DATABASE_URL" : "NAILA_DDL_DATABASE_URL");
const runtimeUrl = required(mode === "test" ? "NAILA_TEST_RUNTIME_DATABASE_URL" : "DATABASE_URL");
const ddl = new URL(databaseUrl);
const runtime = new URL(runtimeUrl);
const expectedDatabase = mode === "test" ? "naila_test" : "naila_db";
const expectedDdlRole = mode === "test" ? "naila_test_ddl" : "naila_ddl";
const expectedRuntimeRole = mode === "test" ? "naila_test_runtime" : "naila_runtime";
if (ddl.pathname.slice(1) !== expectedDatabase || ddl.username !== expectedDdlRole) throw new Error("migration target identity is not authorized");
if (runtime.pathname.slice(1) !== expectedDatabase || runtime.username !== expectedRuntimeRole) throw new Error("runtime target identity is not authorized");

const client = new PrismaClient({ datasources: { db: { url: databaseUrl } } });
function splitStatements(sql: string): string[] {
  const statements: string[] = [];
  let start = 0;
  let dollarQuote = false;
  for (let i = 0; i < sql.length; i += 1) {
    if (sql.startsWith("$$", i)) {
      dollarQuote = !dollarQuote;
      i += 1;
      continue;
    }
    if (sql[i] === ";" && !dollarQuote) {
      const statement = sql.slice(start, i).trim();
      if (statement) statements.push(statement);
      start = i + 1;
    }
  }
  const final = sql.slice(start).trim();
  if (final) statements.push(final);
  return statements;
}
try {
  const identity = await client.$queryRaw<{ current_database: string; current_user: string }[]>(Prisma.sql`select current_database(), current_user`);
  if (identity[0]?.current_database !== expectedDatabase || identity[0]?.current_user !== expectedDdlRole) throw new Error("database identity check failed");
  await client.$executeRaw(Prisma.sql`select set_config('naila.runtime_role', ${expectedRuntimeRole}, false)`);
  const employeeCount = await client.$queryRaw<{ count: bigint }[]>(Prisma.sql`select count(*) as count from employees`);
  console.log(`EMPLOYEE_PRE_MIGRATION database=${expectedDatabase} rows=${employeeCount[0]?.count ?? 0}`);
  for (const migration of ["0004_shared_schema_multitenancy.sql", "0005_organization_timezone.sql", "0006_department_management.sql", "0007_employee_management.sql", "0008_employee_invitation_lifecycle.sql", "0009_invitation_registry.sql", "0010_invitation_registry_privileges.sql", "0011_invitation_registry_lifecycle_privileges.sql", "0012_email_otp_verification.sql", "0013_employee_soft_deletion.sql"]) {
    if (migration === "0005_organization_timezone.sql") {
      const existing = await client.$queryRaw<{ present: boolean }[]>(Prisma.sql`select exists(select 1 from information_schema.columns where table_schema = 'public' and table_name = 'organizations' and column_name = 'timezone') as present`);
      if (existing[0]?.present) continue;
    }
    if (migration === "0009_invitation_registry.sql") {
      const existing = await client.$queryRaw<{ present: boolean }[]>(Prisma.sql`select to_regclass('public.invitation_registry') is not null as present`);
      if (existing[0]?.present) continue;
    }
    const sql = await readFile(resolve(process.cwd(), "migrations", migration), "utf8");
    const statements = splitStatements(sql);
    if (migration === "0006_department_management.sql" || migration === "0007_employee_management.sql" || migration === "0008_employee_invitation_lifecycle.sql" || migration === "0009_invitation_registry.sql" || migration === "0010_invitation_registry_privileges.sql" || migration === "0011_invitation_registry_lifecycle_privileges.sql") {
      await client.$transaction(async (tx) => {
        for (const statement of statements) {
          if (statement.toLowerCase() === "begin" || statement.toLowerCase() === "commit") continue;
          await tx.$executeRawUnsafe(statement);
        }
      });
    } else {
      for (const statement of statements) await client.$executeRawUnsafe(statement);
    }
  }
  console.log(`SHARED_SCHEMA_MIGRATION_PASS database=${expectedDatabase} ddlRole=${expectedDdlRole} runtimeRole=${expectedRuntimeRole}`);
} finally {
  await client.$disconnect();
}
