import { mkdir, writeFile } from "node:fs/promises";
import { loadRootEnvironment } from "@naila/config";
import { NestFactory } from "@nestjs/core";
import { createOpenApiDocument } from "../apps/api/dist/main.js";
import { AppModule } from "../apps/api/dist/app.module.js";

async function main() {
  loadRootEnvironment(process.cwd(), "development");
  process.env.NODE_ENV = "test";
  process.env.AUTH_JWT_SECRET ||= "local-contract-export-secret-01234567890123456789";
  const app = await NestFactory.create(AppModule, { logger: false });
  const document = createOpenApiDocument(app);
  await mkdir("packages/contracts", { recursive: true });
  await writeFile("packages/contracts/openapi.json", `${JSON.stringify(document, null, 2)}\n`);
  await app.close();
}

main().then(() => process.exit(0)).catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
