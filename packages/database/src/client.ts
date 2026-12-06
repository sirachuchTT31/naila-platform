import { PrismaClient } from "@prisma/client";

export type DatabaseRole = "runtime" | "ddl";

export function createDatabaseClient(role: DatabaseRole, url = process.env.DATABASE_URL): PrismaClient {
  if (!url) throw new Error("DATABASE_URL is required");
  if (role !== "runtime" && role !== "ddl") throw new Error("unsupported database role");
  return new PrismaClient({ datasources: { db: { url } } });
}

export async function withTransaction<T>(client: PrismaClient, work: (tx: Parameters<Parameters<PrismaClient["$transaction"]>[0]>[0]) => Promise<T>): Promise<T> {
  return client.$transaction(work as never) as Promise<T>;
}

export async function disconnectDatabase(client: PrismaClient): Promise<void> {
  await client.$disconnect();
}
