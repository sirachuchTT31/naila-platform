import { Prisma, PrismaClient } from "@prisma/client";

export type DatabaseExecutor = PrismaClient | Prisma.TransactionClient;

export async function withTenantContext<T>(
  client: PrismaClient,
  organizationId: string,
  work: (transaction: Prisma.TransactionClient) => Promise<T>,
): Promise<T> {
  if (!/^[0-9a-f-]{36}$/i.test(organizationId)) throw new Error("tenant context is invalid");
  return client.$transaction(async (transaction) => {
    await transaction.$executeRaw(Prisma.sql`select set_config('app.current_organization_id', ${organizationId}, true)`);
    return work(transaction);
  });
}

export async function setTenantContext(
  transaction: Prisma.TransactionClient,
  organizationId: string,
): Promise<void> {
  if (!/^[0-9a-f-]{36}$/i.test(organizationId)) throw new Error("tenant context is invalid");
  await transaction.$executeRaw(Prisma.sql`select set_config('app.current_organization_id', ${organizationId}, true)`);
}
