import {
  authControllerForgot,
  authControllerLogin,
  authControllerLogout,
  authControllerRefresh,
  authControllerRegister,
  authControllerResend,
  authControllerReset,
  authControllerVerify,
  meControllerMe,
} from "@naila/api-client";
import type {
  EmailDto,
  LoginDto,
  RegisterDto,
  ResetPasswordDto,
  TokenDto,
} from "@naila/api-client/model";

export type AuthResult = { accessToken?: string };
export type ApiError = { error?: string | { error?: string } };

const apiBase = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
let accessToken: string | undefined;
let refreshInFlight: Promise<string | undefined> | undefined;
const authChannel =
  typeof window !== "undefined" && "BroadcastChannel" in window
    ? new BroadcastChannel("naila-auth")
    : undefined;
authChannel?.addEventListener("message", (event) => {
  if (event.data?.type === "access-token") accessToken = event.data.token;
  if (event.data?.type === "logout") accessToken = undefined;
});

function csrfToken(): string | undefined {
  if (typeof document === "undefined") return undefined;
  return document.cookie
    .split(";")
    .map((item) => item.trim())
    .find((item) => item.startsWith("naila_csrf="))
    ?.slice(11);
}
function setAccessToken(token: string): void {
  accessToken = token;
  authChannel?.postMessage({ type: "access-token", token });
}

export async function authRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const method = init.method ?? "GET";
  const headers = new Headers(init.headers);
  headers.set("content-type", "application/json");
  if (accessToken) headers.set("authorization", `Bearer ${accessToken}`);
  if (method !== "GET") {
    const csrf = csrfToken();
    if (csrf) headers.set("x-csrf-token", csrf);
  }
  const response = await fetch(`${apiBase}${path}`, { ...init, headers, credentials: "include" });
  if (response.status === 401 && path !== "/api/v1/auth/refresh" && path !== "/api/v1/auth/login") {
    const token = await refreshAccessToken();
    if (token) return authRequest<T>(path, init);
  }
  if (!response.ok) {
    const body = (await response.json().catch(() => ({}))) as ApiError;
    throw new Error(
      typeof body.error === "string" ? body.error : (body.error?.error ?? "request_failed"),
    );
  }
  return response.status === 204 ? (undefined as T) : ((await response.json()) as T);
}

type GeneratedResponse<T> = { data: T; status: number };
type GeneratedCall<T> = (body?: object, options?: RequestInit) => Promise<GeneratedResponse<T>>;

async function generatedRequest<T>(
  call: GeneratedCall<T>,
  body?: object,
  init: RequestInit = {},
  refreshOnUnauthorized = true,
): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set("content-type", "application/json");
  if (accessToken) headers.set("authorization", `Bearer ${accessToken}`);
  if ((init.method ?? "GET") !== "GET") {
    const csrf = csrfToken();
    if (csrf) headers.set("x-csrf-token", csrf);
  }
  const response = await call(body, { ...init, headers, credentials: "include" });
  if (response.status === 401 && refreshOnUnauthorized) {
    await refreshAccessToken();
    return generatedRequest(call, body, init, false);
  }
  if (response.status >= 400) throw new Error("request_failed");
  return response.data;
}

async function refreshAccessToken(): Promise<string | undefined> {
  if (refreshInFlight) return refreshInFlight;
  refreshInFlight = generatedRequest<AuthResult>(
    authControllerRefresh as unknown as GeneratedCall<AuthResult>,
    undefined,
    {
      method: "POST",
    },
    false,
  )
    .then((result) => {
      if (!result.accessToken) throw new Error("request_failed");
      setAccessToken(result.accessToken);
      return result.accessToken;
    })
    .catch(() => {
      accessToken = undefined;
      return undefined;
    })
    .finally(() => {
      refreshInFlight = undefined;
    });
  return refreshInFlight;
}

export const authApi = {
  register: (body: { email: string; password: string }) =>
    generatedRequest(
      authControllerRegister as unknown as GeneratedCall<void>,
      body as RegisterDto,
      {
        method: "POST",
      },
    ),
  login: async (body: { email: string; password: string }) => {
    const result = await generatedRequest<AuthResult>(
      authControllerLogin as unknown as GeneratedCall<AuthResult>,
      body as LoginDto,
      { method: "POST" },
      false,
    );
    if (!result.accessToken) throw new Error("request_failed");
    setAccessToken(result.accessToken);
    return result;
  },
  verify: (token: string) =>
    generatedRequest(
      authControllerVerify as unknown as GeneratedCall<void>,
      { token } as TokenDto,
      {
        method: "POST",
      },
    ),
  resend: (email: string) =>
    generatedRequest(
      authControllerResend as unknown as GeneratedCall<void>,
      { email } as EmailDto,
      {
        method: "POST",
      },
    ),
  forgot: (email: string) =>
    generatedRequest(
      authControllerForgot as unknown as GeneratedCall<void>,
      { email } as EmailDto,
      {
        method: "POST",
      },
    ),
  reset: (body: { token: string; password: string }) =>
    generatedRequest(
      authControllerReset as unknown as GeneratedCall<void>,
      body as ResetPasswordDto,
      {
        method: "POST",
      },
    ),
  me: () =>
    generatedRequest(meControllerMe as unknown as GeneratedCall<{ id: string; status: string }>),
  logout: async () => {
    try {
      await generatedRequest(authControllerLogout as unknown as GeneratedCall<void>, undefined, {
        method: "POST",
      });
    } finally {
      accessToken = undefined;
      authChannel?.postMessage({ type: "logout" });
    }
  },
};
