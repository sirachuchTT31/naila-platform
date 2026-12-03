import { defineConfig } from "orval";

export default defineConfig({
  naila: {
    input: "packages/contracts/openapi.json",
    output: {
      target: "packages/api-client/src/generated.ts",
      client: "fetch",
      mode: "single",
      schemas: "packages/api-client/src/model",
      override: { mutator: { path: "packages/api-client/src/fetcher.ts", name: "apiFetcher" } },
    },
  },
});
