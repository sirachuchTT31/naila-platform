import { defineConfig } from "orval";

export default defineConfig({
  naila: {
    input: "packages/contracts/openapi.json",
    output: {
      target: "packages/api-client/src/generated.ts",
      client: "fetch",
      mode: "single",
      baseUrl: "http://localhost:4000",
      schemas: "packages/api-client/src/model",
    },
  },
});
