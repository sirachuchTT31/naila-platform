import { PrismaClient } from "@prisma/client";

const roles = [
  ["owner", "Organization owner"],
  ["hr_admin", "HR administrator"],
  ["manager", "People manager"],
  ["employee", "Standard employee"],
] as const;

const permissions = [
  ["organization.read", "Read organization data"],
  ["organization.manage", "Manage organization data"],
  ["employee.read", "Read employee data"],
  ["employee.manage", "Manage employee data"],
  ["access.manage", "Manage access assignments"],
  ["audit.read", "Read audit events"],
] as const;

export async function seedFoundationAccess(client: PrismaClient): Promise<void> {
  await client.$transaction(async (tx) => {
    for (const [key, description] of roles) await tx.role.upsert({ where: { key }, create: { key, description, system: true }, update: { description, system: true } });
    for (const [key, description] of permissions) await tx.permission.upsert({ where: { key }, create: { key, description }, update: { description } });
  });
}
