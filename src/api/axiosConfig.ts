/**
 * Normalize VITE_API_BASE_URL so it always ends cleanly with a single `/api`
 * (preventing both missing `/api` and duplicate `/api/api`, and unwrapping
 * accidental Markdown links like `[https://...](https://...)`).
 */
export function normalizeApiBaseUrl(rawUrl?: string): string {
  let cleaned = (rawUrl || "")
    .trim()
    .replace(/^["']|["']$/g, "")
    .trim();

  const mdMatch = cleaned.match(/^\[[^\]]*\]\((https?:\/\/[^)\s]+)\)$/i);
  if (mdMatch) {
    cleaned = mdMatch[1];
  }

  const trimmed = cleaned.trim().replace(/\/+$/, "");
  if (!trimmed) {
    const isLocalHost =
      typeof window !== "undefined" &&
      (window.location.hostname === "localhost" ||
        window.location.hostname === "127.0.0.1");
    return import.meta.env.DEV || isLocalHost ? "http://localhost:8080/api" : "/api";
  }

  const collapsed = trimmed.replace(/(\/api)+$/i, "/api");
  return /\/api$/i.test(collapsed) ? collapsed : `${collapsed}/api`;
}

export const API_BASE_URL = normalizeApiBaseUrl(import.meta.env.VITE_API_BASE_URL);

export const TOKEN_STORAGE_KEY = "physiqo_token";
export const USER_STORAGE_KEY = "physiqo_user";
export const AUTH_CHANGE_EVENT = "physiqo-auth-change";
const DEFAULT_TIMEOUT_MS = 65000;

export interface AuthUser {
  id: string;
  email: string;
  firstName?: string;
  lastName?: string;
  avatarUrl?: string | null;
}

export interface ApiRequestConfig {
  params?: Record<string, string | number | boolean | undefined | null>;
  headers?: Record<string, string>;
  timeout?: number;
}

export interface ApiResponse<T = any> {
  data: T;
  status: number;
  headers: Headers;
}

export class ApiRequestError extends Error {
  response?: {
    status: number;
    data: unknown;
  };
  isNetworkError: boolean;

  constructor(
    message: string,
    options?: { status?: number; data?: unknown; isNetworkError?: boolean }
  ) {
    super(message);
    this.name = "ApiRequestError";
    this.isNetworkError = Boolean(options?.isNetworkError);
    if (options?.status !== undefined) {
      this.response = {
        status: options.status,
        data: options.data,
      };
    }
  }
}

/**
 * Extract JWT token from common Spring Boot response shapes (`token`, `accessToken`, `jwt`).
 */
export function extractAuthToken(payload: unknown): string | null {
  if (!payload) return null;
  if (typeof payload === "string" && payload.split(".").length === 3) {
    return payload;
  }
  if (typeof payload !== "object") return null;

  const obj = payload as Record<string, unknown>;
  const candidates = [
    obj.token,
    obj.accessToken,
    obj.jwt,
    (obj.data as Record<string, unknown> | undefined)?.token,
    (obj.data as Record<string, unknown> | undefined)?.accessToken,
    (obj.data as Record<string, unknown> | undefined)?.jwt,
  ];

  for (const candidate of candidates) {
    if (typeof candidate === "string" && candidate.trim().length > 0) {
      return candidate.replace(/^Bearer\s+/i, "").trim();
    }
  }
  return null;
}

function decodeJwtPayload(token: string): Record<string, unknown> | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), "=");
    return JSON.parse(atob(padded)) as Record<string, unknown>;
  } catch {
    return null;
  }
}

export function extractAuthUser(
  payload: unknown,
  token?: string | null,
  fallbackEmail?: string
): AuthUser | null {
  const obj = (payload && typeof payload === "object" ? payload : {}) as Record<string, unknown>;
  const rawUser =
    (obj.user as Record<string, unknown> | undefined) ||
    ((obj.data as Record<string, unknown> | undefined)?.user as Record<string, unknown> | undefined) ||
    obj;

  const jwtClaims = token ? decodeJwtPayload(token) : null;

  const id = String(
    rawUser.id ||
      rawUser._id ||
      rawUser.userId ||
      jwtClaims?.userId ||
      jwtClaims?.id ||
      jwtClaims?.sub ||
      ""
  );
  const email = String(
    rawUser.email ||
      jwtClaims?.email ||
      (typeof jwtClaims?.sub === "string" && jwtClaims.sub.includes("@") ? jwtClaims.sub : "") ||
      fallbackEmail ||
      ""
  );

  if (!id && !email) return null;

  return {
    id,
    email,
    firstName: (rawUser.firstName ?? rawUser.first_name ?? jwtClaims?.firstName) as string | undefined,
    lastName: (rawUser.lastName ?? rawUser.last_name ?? jwtClaims?.lastName) as string | undefined,
    avatarUrl: (rawUser.avatarUrl ??
      rawUser.profileImageUrl ??
      rawUser.profile_image_url ??
      null) as string | null,
  };
}

export function getAuthToken(): string | null {
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function getStoredUser(): AuthUser | null {
  const raw = localStorage.getItem(USER_STORAGE_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AuthUser;
  } catch {
    return null;
  }
}

export function saveAuthSession(token: string, user?: AuthUser | null): void {
  localStorage.setItem(TOKEN_STORAGE_KEY, token);
  if (user) {
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
  }
  window.dispatchEvent(new Event(AUTH_CHANGE_EVENT));
}

export function clearAuthSession(): void {
  localStorage.removeItem(TOKEN_STORAGE_KEY);
  localStorage.removeItem(USER_STORAGE_KEY);
  localStorage.removeItem("token");
  window.dispatchEvent(new Event(AUTH_CHANGE_EVENT));
}

export function getApiErrorMessage(
  error: unknown,
  fallback = "Something went wrong. Please try again."
): string {
  if (error instanceof ApiRequestError) {
    if (error.isNetworkError || !error.response) {
      return `Cannot connect to backend at ${API_BASE_URL}. Please ensure the Spring Boot server is running and CORS is configured.`;
    }

    const { status, data } = error.response;
    if (typeof data === "string" && data.trim()) {
      const lower = data.trim().toLowerCase();
      if (!lower.startsWith("<!doctype") && !lower.startsWith("<html")) {
        return data;
      }
    }
    if (data && typeof data === "object") {
      const obj = data as Record<string, unknown>;
      if (typeof obj.message === "string" && obj.message.trim()) return obj.message;
      if (typeof obj.error === "string" && obj.error.trim()) return obj.error;
      if (Array.isArray(obj.errors) && obj.errors.length > 0) {
        return obj.errors.map((e) => (typeof e === "string" ? e : JSON.stringify(e))).join(", ");
      }
      if (obj.errors && typeof obj.errors === "object") {
        return Object.values(obj.errors).join(", ");
      }
    }

    if (status === 401) return "Invalid email or password, or your session has expired.";
    if (status === 403) return "You do not have permission to perform this action.";
    if (status === 405) {
      return API_BASE_URL === "/api"
        ? "Backend API URL is not configured (received 405 from frontend host). Set VITE_API_BASE_URL to your deployed Spring Boot backend URL (e.g. https://your-backend.onrender.com/api) in Vercel and redeploy."
        : `Method not allowed (405) at ${API_BASE_URL}. Verify VITE_API_BASE_URL points to your Spring Boot /api endpoint.`;
    }
    if (status === 409) return "An account with this email already exists.";
    return `Request failed (${status}).`;
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }
  return fallback;
}

const PUBLIC_PATHS = ["/", "/auth"];

function buildUrl(path: string, params?: ApiRequestConfig["params"]): string {
  const normalizedBase = API_BASE_URL.replace(/\/+$/, "");
  let normalizedPath = path.startsWith("/") ? path : `/${path}`;
  if (/\/api$/i.test(normalizedBase) && /^\/api(\/|$)/i.test(normalizedPath)) {
    normalizedPath = normalizedPath.replace(/^\/api/i, "") || "/";
  }
  const origin =
    typeof window !== "undefined" ? window.location.origin : "http://localhost:5173";
  const url =
    path.startsWith("http://") || path.startsWith("https://")
      ? new URL(path)
      : new URL(`${normalizedBase}${normalizedPath}`, origin);

  if (params) {
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== null && value !== "") {
        url.searchParams.set(key, String(value));
      }
    }
  }
  return url.toString();
}

async function parseResponseBody(res: Response): Promise<unknown> {
  if (res.status === 204) return null;
  const text = await res.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

async function request<T = any>(
  method: string,
  url: string,
  body?: unknown,
  config?: ApiRequestConfig
): Promise<ApiResponse<T>> {
  const controller = new AbortController();
  const timeoutMs = config?.timeout ?? DEFAULT_TIMEOUT_MS;
  const timeoutId = window.setTimeout(() => controller.abort(), timeoutMs);

  const headers: Record<string, string> = {
    ...(config?.headers || {}),
  };

  const isAuthEndpoint =
    url.includes("/auth/login") ||
    url.includes("/auth/register") ||
    url.includes("/auth/forgot-password");

  const token = getAuthToken();
  if (token && !isAuthEndpoint) {
    headers.Authorization = `Bearer ${token}`;
  }

  const isFormData = typeof FormData !== "undefined" && body instanceof FormData;
  if (isFormData) {
    // Let fetch compute the multipart boundary automatically
    delete headers["Content-Type"];
    delete headers["content-type"];
  } else if (body !== undefined && !headers["Content-Type"] && !headers["content-type"]) {
    headers["Content-Type"] = "application/json";
  }

  const init: RequestInit = {
    method,
    headers,
    signal: controller.signal,
  };

  if (body !== undefined && method !== "GET" && method !== "HEAD") {
    init.body = isFormData ? (body as FormData) : JSON.stringify(body);
  }

  try {
    const res = await fetch(buildUrl(url, config?.params), init);
    const data = await parseResponseBody(res);

    if (!res.ok) {
      if (res.status === 401 && !isAuthEndpoint) {
        const currentPath = window.location.pathname;
        if (getAuthToken()) {
          clearAuthSession();
        } else if (!PUBLIC_PATHS.includes(currentPath)) {
          window.dispatchEvent(new Event(AUTH_CHANGE_EVENT));
        }
      }

      throw new ApiRequestError(`Request failed with status ${res.status}`, {
        status: res.status,
        data,
      });
    }

    return {
      data: data as T,
      status: res.status,
      headers: res.headers,
    };
  } catch (err) {
    if (err instanceof ApiRequestError) {
      throw err;
    }
    if (err instanceof DOMException && err.name === "AbortError") {
      throw new ApiRequestError("Request timed out", { isNetworkError: true });
    }
    throw new ApiRequestError(
      err instanceof Error ? err.message : "Network error",
      { isNetworkError: true }
    );
  } finally {
    window.clearTimeout(timeoutId);
  }
}

const apiClient = {
  get: <T = any>(url: string, config?: ApiRequestConfig) =>
    request<T>("GET", url, undefined, config),
  post: <T = any>(url: string, body?: unknown, config?: ApiRequestConfig) =>
    request<T>("POST", url, body, config),
  put: <T = any>(url: string, body?: unknown, config?: ApiRequestConfig) =>
    request<T>("PUT", url, body, config),
  patch: <T = any>(url: string, body?: unknown, config?: ApiRequestConfig) =>
    request<T>("PATCH", url, body, config),
  delete: <T = any>(url: string, config?: ApiRequestConfig) =>
    request<T>("DELETE", url, undefined, config),
};

export default apiClient;
