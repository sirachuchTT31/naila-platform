import { defineWorkspace } from "vitest/config";

export default defineWorkspace([
  "apps/api/vitest.config.ts",
  "apps/liff/vitest.config.ts",
  "apps/backoffice/vitest.config.ts",
  "packages/*/vitest.config.ts",
]);
