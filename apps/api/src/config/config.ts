import { plainToInstance } from "class-transformer";
import { IsIn, IsOptional, IsString, validateSync } from "class-validator";

class Environment {
  @IsOptional() @IsIn(["development", "test", "production"]) NODE_ENV?: string;
  @IsString() AUTH_JWT_SECRET!: string;
  @IsString() DATABASE_URL!: string;
  @IsOptional() @IsIn(["smtp", "mock"]) EMAIL_PROVIDER?: string;
  @IsOptional() @IsString() AUTH_CORS_ORIGINS?: string;
}
export function validateEnvironment(config: Record<string, unknown>): Record<string, unknown> {
  const environment = plainToInstance(Environment, config);
  const errors = validateSync(environment, { whitelist: true });
  if (errors.length) throw new Error("invalid environment configuration");
  return config;
}

export function validateApplicationDatabaseUrl(
  value: string,
  nodeEnv = process.env.NODE_ENV,
): void {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error("DATABASE_URL must be a valid PostgreSQL URL");
  }
  if (url.protocol !== "postgresql:")
    throw new Error("DATABASE_URL must use the postgresql protocol");
  if (!url.pathname.slice(1)) throw new Error("DATABASE_URL must include a database name");
  const expectedDatabase = nodeEnv === "test" ? "naila_test" : "naila_db";
  if (nodeEnv !== "production" && url.pathname.slice(1) !== expectedDatabase) {
    throw new Error(`local application DATABASE_URL must target ${expectedDatabase}`);
  }
}
