import { readFileSync } from "node:fs";
import { resolve } from "node:path";

export type EnvironmentMode = "development" | "test" | "production";

export function loadEnvironmentFile(filePath: string): void {
  const contents = readFileSync(filePath, "utf8");
  for (const line of contents.split(/\r?\n/)) {
    const match = line.match(/^\s*([^#=]+)\s*=\s*(.*?)\s*$/);
    if (!match) continue;
    const name = match[1];
    const value = (match[2] ?? "").replace(/^"|"$/g, "");
    if (name && process.env[name] === undefined) process.env[name] = value;
  }
}

export function loadRootEnvironment(repositoryDirectory: string, mode: EnvironmentMode): void {
  if (mode === "production") return;
  loadEnvironmentFile(resolve(repositoryDirectory, ".env"));
}

export function assertTestDatabaseEnvironment(): void {
  const runtime = new URL(required("NAILA_TEST_RUNTIME_DATABASE_URL"));
  const ddl = new URL(required("NAILA_TEST_DDL_DATABASE_URL"));
  if (runtime.pathname !== "/naila_test" || ddl.pathname !== "/naila_test") {
    throw new Error("test database must be naila_test");
  }
  if (runtime.username !== "naila_test_runtime" || ddl.username !== "naila_test_ddl") {
    throw new Error("test database roles are not authorized");
  }
}

export function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is required`);
  return value;
}

export function requireDatabaseUrl(): string {
  const value = required("DATABASE_URL");
  let url: URL;
  try { url = new URL(value); } catch { throw new Error("DATABASE_URL must be a valid PostgreSQL URL"); }
  if (url.protocol !== "postgresql:") throw new Error("DATABASE_URL must use the postgresql protocol");
  if (url.pathname === "/" || !url.pathname.slice(1)) throw new Error("DATABASE_URL must include a database name");
  return value;
}
