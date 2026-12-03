const { execFileSync } = require("node:child_process");

const changes = execFileSync(
  "git",
  ["status", "--porcelain", "--", "packages/contracts/openapi.json", "packages/api-client/src"],
  { encoding: "utf8" },
).trim();

if (changes) {
  process.stderr.write(`Generated API contract/client differs from Git baseline:\n${changes}\n`);
  process.exitCode = 1;
} else {
  process.stdout.write("Generated API contract/client matches Git baseline.\n");
}
