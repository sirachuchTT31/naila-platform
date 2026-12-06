import tseslint from "typescript-eslint";

const restrictedImports = [
  {
    name: "@naila/database",
    message: "Database access belongs in the API/backend boundary.",
  },
];

export default [
  { ignores: ["**/dist/**", "**/build/**", "**/coverage/**", "**/node_modules/**"] },
  ...tseslint.configs.recommended,
  {
    files: ["**/*.{js,mjs,cjs,ts,tsx}"],
    rules: { "no-restricted-imports": ["error", { paths: restrictedImports }] },
  },
];
