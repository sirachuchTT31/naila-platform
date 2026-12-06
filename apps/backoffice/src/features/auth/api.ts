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
  organizationControllerCreate,
  organizationControllerDetail,
  organizationControllerList,
  departmentControllerList,
  departmentControllerCreate,
  departmentControllerDetail,
  departmentControllerUpdate,
  employeeControllerList,
  employeeControllerCreate,
  employeeControllerDetail,
  employeeControllerUpdate,
  employeeControllerRemove,
  invitationControllerCreate,
  invitationControllerRegenerate,
  invitationControllerStatus,
  invitationControllerRevoke,
} from "@naila/api-client";
import type {
  EmailDto,
  LoginDto,
  RegisterDto,
  ResetPasswordDto,
  VerifyEmailDto,
  CreateOrganizationDto,
  OrganizationSummaryDto,
  CreateDepartmentDto,
  UpdateDepartmentDto,
  CreateEmployeeDto,
  UpdateEmployeeDto,
} from "@naila/api-client/model";
import { ApiRequestError, normalizeApiError } from "./errors";

export type AuthResult = { accessToken?: string };
export type InvitationContinuation = {
  active: boolean;
  data?: {
    organizationName: string;
    employeeEmail: string | null;
    expiresAt: string;
    status: string;
  };
};

function apiBase(): string {
  const value = process.env.NEXT_PUBLIC_API_URL;
  if (!value) throw new Error("NEXT_PUBLIC_API_URL is required");
  return value.replace(/\/$/, "");
}
let accessToken: string | undefined;
let refreshInFlight: Promise<string | undefined> | undefined;
const authEventListeners = new Set<(event: "session-expired" | "logout") => void>();
export function subscribeAuthEvents(
  listener: (event: "session-expired" | "logout") => void,
): () => void {
  authEventListeners.add(listener);
  return () => authEventListeners.delete(listener);
}
function emitAuthEvent(event: "session-expired" | "logout"): void {
  authEventListeners.forEach((listener) => listener(event));
  authChannel?.postMessage({ type: event });
}
const authChannel =
  typeof window !== "undefined" && "BroadcastChannel" in window
    ? new BroadcastChannel("naila-auth")
    : undefined;
authChannel?.addEventListener("message", (event) => {
  if (event.data?.type === "access-token") accessToken = event.data.token;
  if (event.data?.type === "logout" || event.data?.type === "session-expired") {
    accessToken = undefined;
    authEventListeners.forEach((listener) => listener(event.data.type));
  }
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
  const target = path.startsWith("/api/invitation/") ? path : `${apiBase()}${path}`;
  const response = await fetch(target, { ...init, headers, credentials: "include" });
  const errorBody = !response.ok ? await response.json().catch(() => ({})) : undefined;
  const error = errorBody === undefined ? undefined : normalizeApiError(errorBody, response.status);
  if (
    response.status === 401 &&
    error?.code !== "invitation_context_required" &&
    error?.code !== "email_verification_required" &&
    path !== "/api/v1/auth/refresh" &&
    path !== "/api/v1/auth/login"
  ) {
    const token = await refreshAccessToken();
    if (token) return authRequest<T>(path, init);
  }
  if (!response.ok) {
    throw new ApiRequestError(error!);
  }
  return response.status === 204 ? (undefined as T) : ((await response.json()) as T);
}

type ApiRequestOptions = RequestInit & { apiBaseUrl: string };
type GeneratedResponse<T> = { data: T; status: number; headers: Headers };
type GeneratedCall<T> = (
  body?: object,
  options?: ApiRequestOptions,
) => Promise<GeneratedResponse<T>>;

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
  const response = await call(body, {
    ...init,
    headers,
    credentials: "include",
    apiBaseUrl: apiBase(),
  });
  if (response.status === 401 && refreshOnUnauthorized) {
    await refreshAccessToken();
    return generatedRequest(call, body, init, false);
  }
  if (response.status >= 400) {
    throw new ApiRequestError(
      normalizeApiError(
        response.data,
        response.status,
        response.headers.get("x-request-id") ?? undefined,
      ),
    );
  }
  return response.data;
}

async function refreshAccessToken(notifyOnFailure = true): Promise<string | undefined> {
  if (refreshInFlight) return refreshInFlight;
  refreshInFlight = generatedRequest<AuthResult>(
    ((_, options) => authControllerRefresh(options)) as GeneratedCall<AuthResult>,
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
      if (notifyOnFailure) emitAuthEvent("session-expired");
      return undefined;
    })
    .finally(() => {
      refreshInFlight = undefined;
    });
  return refreshInFlight;
}

export const authApi = {
  restoreInvitationSession: async () => Boolean(accessToken || (await refreshAccessToken(false))),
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
  invitationContinuation: async () => {
    const response = await fetch("/api/invitation/continuation", { credentials: "same-origin" });
    const body = await response.json();
    if (!response.ok) throw new ApiRequestError(normalizeApiError(body, response.status));
    return body as InvitationContinuation;
  },
  verify: (value: VerifyEmailDto) =>
    generatedRequest(authControllerVerify as unknown as GeneratedCall<void>, value, {
      method: "POST",
    }),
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
    generatedRequest(((_, options) => meControllerMe(options)) as GeneratedCall<{
      id: string;
      status: string;
    }>),
  logout: async () => {
    try {
      await generatedRequest(
        ((_, options) => authControllerLogout(options)) as GeneratedCall<void>,
        undefined,
        {
          method: "POST",
        },
      );
    } finally {
      accessToken = undefined;
      emitAuthEvent("logout");
    }
  },
};

export const organizationApi = {
  create: (body: { name: string; timezone?: string }) =>
    generatedRequest<OrganizationSummaryDto>(
      organizationControllerCreate as unknown as GeneratedCall<OrganizationSummaryDto>,
      body as CreateOrganizationDto,
      { method: "POST" },
    ),
  list: () =>
    generatedRequest<OrganizationSummaryDto[]>(((_, options) =>
      organizationControllerList(options)) as GeneratedCall<OrganizationSummaryDto[]>),
  detail: (organizationId: string) =>
    generatedRequest<OrganizationSummaryDto>(
      ((_, options) =>
        organizationControllerDetail(
          organizationId,
          options,
        )) as GeneratedCall<OrganizationSummaryDto>,
      undefined,
      { method: "GET" },
    ),
};

export const departmentApi = {
  list: (
    organizationId: string,
    query: {
      search?: string;
      status?: "active" | "inactive";
      page?: number;
      pageSize?: number;
    } = {},
  ) =>
    generatedRequest(
      ((_, options) =>
        departmentControllerList(
          organizationId,
          { ...query, page: query.page?.toString(), pageSize: query.pageSize?.toString() },
          options,
        )) as GeneratedCall<unknown>,
      undefined,
      { method: "GET", headers: { "x-query": JSON.stringify(query) } },
    ),
  create: (organizationId: string, body: CreateDepartmentDto) =>
    generatedRequest(
      ((payload, options) =>
        departmentControllerCreate(
          organizationId,
          payload as CreateDepartmentDto,
          options,
        )) as GeneratedCall<unknown>,
      body,
      { method: "POST" },
    ),
  detail: (organizationId: string, departmentId: string) =>
    generatedRequest(
      ((_, options) =>
        departmentControllerDetail(
          organizationId,
          departmentId,
          options,
        )) as GeneratedCall<unknown>,
      undefined,
      { method: "GET" },
    ),
  update: (organizationId: string, departmentId: string, body: UpdateDepartmentDto) =>
    generatedRequest(
      ((payload, options) =>
        departmentControllerUpdate(
          organizationId,
          departmentId,
          payload as UpdateDepartmentDto,
          options,
        )) as GeneratedCall<unknown>,
      body,
      { method: "PATCH" },
    ),
};

export const employeeApi = {
  list: (
    organizationId: string,
    query: {
      search?: string;
      departmentId?: string;
      status?: "active" | "inactive" | "terminated";
      page?: number;
      pageSize?: number;
    } = {},
  ) =>
    generatedRequest(
      ((_, options) =>
        employeeControllerList(
          organizationId,
          { ...query, page: query.page?.toString(), pageSize: query.pageSize?.toString() },
          options,
        )) as GeneratedCall<unknown>,
      undefined,
      { method: "GET" },
    ),
  create: (organizationId: string, body: CreateEmployeeDto) =>
    generatedRequest(
      ((payload, options) =>
        employeeControllerCreate(
          organizationId,
          payload as CreateEmployeeDto,
          options,
        )) as GeneratedCall<unknown>,
      body,
      { method: "POST" },
    ),
  detail: (organizationId: string, employeeId: string) =>
    generatedRequest(
      ((_, options) =>
        employeeControllerDetail(organizationId, employeeId, options)) as GeneratedCall<unknown>,
      undefined,
      { method: "GET" },
    ),
  update: (organizationId: string, employeeId: string, body: UpdateEmployeeDto) =>
    generatedRequest(
      ((payload, options) =>
        employeeControllerUpdate(
          organizationId,
          employeeId,
          payload as UpdateEmployeeDto,
          options,
        )) as GeneratedCall<unknown>,
      body,
      { method: "PATCH" },
    ),
  remove: (organizationId: string, employeeId: string) =>
    generatedRequest(
      ((_, options) =>
        employeeControllerRemove(organizationId, employeeId, options)) as GeneratedCall<void>,
      undefined,
      { method: "DELETE" },
    ),
};

export const invitationApi = {
  continuation: () => authRequest<InvitationContinuation>("/api/invitation/continuation"),
  acceptContinuation: async () => {
    if (!(await authApi.restoreInvitationSession()))
      throw new ApiRequestError(normalizeApiError({ error: "invitation_login_required" }, 401));
    return authRequest<{ organizationId: string }>("/api/invitation/continuation", {
      method: "POST",
    });
  },
  create: (organizationId: string, employeeId: string) =>
    generatedRequest(
      ((payload, options) =>
        invitationControllerCreate(
          organizationId,
          payload as { employeeId: string },
          options,
        )) as GeneratedCall<unknown>,
      { employeeId },
      { method: "POST" },
    ),
  regenerate: (organizationId: string, employeeId: string) =>
    generatedRequest(
      ((_, options) =>
        invitationControllerRegenerate(
          organizationId,
          employeeId,
          options,
        )) as GeneratedCall<unknown>,
      undefined,
      { method: "POST" },
    ),
  status: (organizationId: string, employeeId: string) =>
    generatedRequest(((_, options) =>
      invitationControllerStatus(organizationId, employeeId, options)) as GeneratedCall<unknown>),
  revoke: (organizationId: string, invitationId: string) =>
    generatedRequest(
      ((_, options) =>
        invitationControllerRevoke(
          organizationId,
          invitationId,
          options,
        )) as GeneratedCall<unknown>,
      undefined,
      { method: "PATCH" },
    ),
  validatePublic: (token: string) =>
    fetch(`${apiBase}/api/v1/invitations/${encodeURIComponent(token)}`, {
      credentials: "omit",
    }).then(async (response) => {
      const body = await response.json();
      if (!response.ok) throw new ApiRequestError(normalizeApiError(body, response.status));
      return body.data;
    }),
  acceptPublic: (token: string) =>
    authRequest(`/api/v1/invitations/${encodeURIComponent(token)}/accept`, { method: "POST" }),
};
