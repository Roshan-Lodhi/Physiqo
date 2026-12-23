import axios, { AxiosError, InternalAxiosRequestConfig } from "axios";

export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8080/api";

export const TOKEN_STORAGE_KEY = "physiqo_token";
export const USER_STORAGE_KEY = "physiqo_user";
export const AUTH_CHANGE_EVENT = "physiqo-auth-change";

export interface AuthUser {
  id: string;
  email: string;
  firstName?: string;
  lastName?: string;
  avatarUrl?: string | null;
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

export function extractAuthUser(payload: unknown, token?: string | null, fallbackEmail?: string): AuthUser | null {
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
    avatarUrl: (rawUser.avatarUrl ?? rawUser.profileImageUrl ?? rawUser.profile_image_url ?? null) as string | null,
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

export function getApiErrorMessage(error: unknown, fallback = "Something went wrong. Please try again."): string {
  if (axios.isAxiosError(error)) {
    const axiosErr = error as AxiosError<Record<string, unknown>>;
    if (!axiosErr.response) {
      return `Cannot connect to backend at ${API_BASE_URL}. Please ensure the Spring Boot server is running and CORS is configured.`;
    }

    const data = axiosErr.response.data;
    if (typeof data === "string" && data.trim()) {
      return data;
    }
    if (data && typeof data === "object") {
      if (typeof data.message === "string" && data.message.trim()) return data.message;
      if (typeof data.error === "string" && data.error.trim()) return data.error;
      if (Array.isArray(data.errors) && data.errors.length > 0) {
        return data.errors.map((e) => (typeof e === "string" ? e : JSON.stringify(e))).join(", ");
      }
      if (data.errors && typeof data.errors === "object") {
        return Object.values(data.errors).join(", ");
      }
    }

    if (axiosErr.response.status === 401) {
      return "Invalid email or password, or your session has expired.";
    }
    if (axiosErr.response.status === 403) {
      return "You do not have permission to perform this action.";
    }
    if (axiosErr.response.status === 409) {
      return "An account with this email already exists.";
    }
    return `Request failed (${axiosErr.response.status}).`;
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }
  return fallback;
}

const PUBLIC_PATHS = ["/", "/auth"];

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 15000,
});

apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = getAuthToken();
    if (token) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    const status = error.response?.status;
    const requestUrl = error.config?.url || "";
    const isAuthEndpoint =
      requestUrl.includes("/auth/login") ||
      requestUrl.includes("/auth/register") ||
      requestUrl.includes("/auth/forgot-password");

    if (status === 401 && !isAuthEndpoint) {
      const currentPath = window.location.pathname;
      if (getAuthToken()) {
        clearAuthSession();
      } else if (!PUBLIC_PATHS.includes(currentPath)) {
        window.dispatchEvent(new Event(AUTH_CHANGE_EVENT));
      }
    }

    return Promise.reject(error);
  }
);

export default apiClient;
