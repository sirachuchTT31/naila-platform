import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { Prisma, PrismaClient } from "@prisma/client";
import { assertTestDatabaseEnvironment, loadRootEnvironment, required } from "@naila/config";

loadRootEnvironment("../..", "test");
assertTestDatabaseEnvironment();

const ddl = new PrismaClient({ datasources: { db: { url: required("NAILA_TEST_DDL_DATABASE_URL") } } });
const runtime = new PrismaClient({ datasources: { db: { url: required("NAILA_TEST_RUNTIME_DATABASE_URL") } } });
const organizationA = randomUUID();
const organizationB = randomUUID();
const membershipA = randomUUID();
const membershipB = randomUUID();
const employeeA = randomUUID();

async function main(): Promise<void> {
  const identity = await ddl.$queryRaw<{ current_database: string; current_user: string }[]>`select current_database(), current_user`;
  assert.deepEqual(identity[0], { current_database: "naila_test", current_user: "naila_test_ddl" });
  await ddl.$executeRaw(Prisma.sql`insert into organizations (id, slug, name, status) values (${organizationA}::uuid, ${`shared-a-${organizationA.slice(0, 8)}`}, ${"Shared A"}, ${"active"}), (${organizationB}::uuid, ${`shared-b-${organizationB.slice(0, 8)}`}, ${"Shared B"}, ${"active"})`);
  await ddl.$executeRaw(Prisma.sql`insert into users (id) values (${randomUUID()}::uuid), (${randomUUID()}::uuid)`);
  const users = await ddl.$queryRaw<{ id: string }[]>`select id from users order by created_at desc limit 2`;
  await ddl.$executeRaw(Prisma.sql`insert into organization_memberships (id, organization_id, user_id) values (${membershipA}::uuid, ${organizationA}::uuid, ${users[0].id}::uuid), (${membershipB}::uuid, ${organizationB}::uuid, ${users[1].id}::uuid)`);
  await ddl.$executeRaw(Prisma.sql`select set_config('app.current_organization_id', ${organizationA}, false)`);
  await ddl.$executeRaw(Prisma.sql`insert into departments (organization_id, code, name) values (${organizationA}::uuid, ${"SHARED"}, ${"Shared Department"})`);
  const department = await ddl.$queryRaw<{ id: string }[]>`select id from departments where organization_id = ${organizationA}::uuid`;
  await ddl.$executeRaw(Prisma.sql`insert into employees (id, organization_id, department_id, membership_id, employee_code, display_name) values (${employeeA}::uuid, ${organizationA}::uuid, ${department[0].id}::uuid, ${membershipA}::uuid, ${"SHARED-001"}, ${"Shared Employee"})`);
  const visibleA = await runtime.$transaction(async (tx) => {
    await tx.$executeRaw(Prisma.sql`select set_config('app.current_organization_id', ${organizationA}, true)`);
    return tx.$queryRaw<{ id: string }[]>(Prisma.sql`select id from employees`);
  });
  assert.deepEqual(visibleA.map((row) => row.id), [employeeA]);
  const hiddenB = await runtime.$transaction(async (tx) => {
    await tx.$executeRaw(Prisma.sql`select set_config('app.current_organization_id', ${organizationB}, true)`);
    return tx.$queryRaw<{ id: string }[]>(Prisma.sql`select id from employees`);
  });
  assert.deepEqual(hiddenB, []);
  assert.deepEqual(await runtime.$queryRaw<{ id: string }[]>(Prisma.sql`select id from employees`), []);
  await assert.rejects(() => runtime.$executeRaw(Prisma.sql`insert into employees (organization_id, membership_id, employee_code, display_name) values (${organizationB}::uuid, ${membershipA}::uuid, ${"CROSS-001"}, ${"Cross Tenant"})`));
  await assert.rejects(() => runtime.$executeRawUnsafe(`drop table public.employees`));
  console.log("SHARED_SCHEMA PASS: identity, RLS read/write isolation, missing context fail-closed, runtime DDL denial");
}

main().finally(async () => {
  await ddl.$executeRaw(Prisma.sql`delete from organizations where id in (${organizationA}::uuid, ${organizationB}::uuid)`);
  await Promise.all([ddl.$disconnect(), runtime.$disconnect()]);
});
