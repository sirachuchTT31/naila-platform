import { mkdir, writeFile } from "node:fs/promises";
import { NestFactory } from "@nestjs/core";
import { createOpenApiDocument } from "../apps/api/src/main";
import { AppModule } from "../apps/api/src/app.module";

async function main() {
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
