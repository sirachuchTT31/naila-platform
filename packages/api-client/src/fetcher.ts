export type ApiFetchOptions = RequestInit & { apiBaseUrl?: string };

export async function apiFetcher<T>(path: string, options: ApiFetchOptions): Promise<T> {
  const { apiBaseUrl, ...request } = options;
  if (!apiBaseUrl) throw new Error("API base URL is required");
  const response = await fetch(`${apiBaseUrl.replace(/\/$/, "")}${path}`, request);
  const body = await response.text();
  return { data: body ? JSON.parse(body) : undefined, status: response.status, headers: response.headers } as T;
}
