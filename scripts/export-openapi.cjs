const { mkdir, writeFile } = require("node:fs/promises");
const { readFileSync } = require("node:fs");
const { createApp, createOpenApiDocument } = require("../apps/api/dist/main");

for (const line of readFileSync(".env.local", "utf8").split(/\r?\n/)) {
  const match = line.match(/^\s*([^#=]+)\s*=\s*"?(.*?)"?\s*$/);
  if (match) process.env[match[1]] = match[2];
}
process.env.NODE_ENV = "test";
process.env.AUTH_JWT_SECRET ||= "local-contract-export-secret-01234567890123456789";

async function main() {
  const app = await createApp();
  const document = createOpenApiDocument(app);
  await mkdir("packages/contracts", { recursive: true });
  await writeFile("packages/contracts/openapi.json", `${JSON.stringify(document, null, 2)}\n`);
  await app.close();
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
