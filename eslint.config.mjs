const restrictedImports = [
  {
    name: "@naila/database",
    message: "Database access belongs in the API/backend boundary.",
  },
];

export default [
  { ignores: ["**/dist/**", "**/build/**", "**/coverage/**", "**/node_modules/**"] },
  {
    files: ["**/*.{js,mjs,cjs,ts,tsx}"],
    rules: { "no-restricted-imports": ["error", { paths: restrictedImports }] },
  },
];
