export function applicationBaseUrl(value: string | undefined, production = false): URL {
  if (!value) throw new Error("APP_URL must be an absolute frontend URL");
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error("APP_URL must be an absolute frontend URL");
  }
  if (
    !["http:", "https:"].includes(url.protocol) ||
    !url.hostname ||
    url.username ||
    url.password ||
    url.pathname !== "/" ||
    url.search ||
    url.hash ||
    (production && url.protocol !== "https:")
  ) {
    throw new Error("APP_URL must be an HTTP(S) frontend origin (HTTPS in production)");
  }
  return url;
}

export function applicationUrl(
  base: string | undefined,
  path: `/${string}`,
  parameters: Record<string, string> = {},
  production = false,
): string {
  const origin = applicationBaseUrl(base, production);
  if (path.startsWith("//") || path.includes("..") || path.includes("?"))
    throw new Error("Invalid application route");
  const url = new URL(path, origin);
  for (const [key, value] of Object.entries(parameters)) url.searchParams.set(key, value);
  return url.toString();
}
