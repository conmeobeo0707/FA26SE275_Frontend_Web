import axios, { AxiosError, type InternalAxiosRequestConfig } from "axios";
import { clearAccessToken, getAccessToken, setAccessToken } from "./tokenStorage";

interface LoginResponseData {
  accessToken: string;
}

interface RetryableRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

/** Dispatched when a session dies and can't be silently refreshed (refresh
 * call itself 401s, or a retried request still 401s). `AuthContext` listens
 * for this to clear its in-memory user without api.ts needing to import it
 * (which would create a circular import, since authService imports api.ts). */
export const AUTH_FORCED_LOGOUT_EVENT = "auth:forced-logout";

const api = axios.create({
  baseURL: `${import.meta.env.VITE_API_BASE_URL}`,
  headers: {
    "Content-Type": "application/json",
  },
  // Needed so the backend's HttpOnly `refresh_token` cookie is sent/received
  // on /api/v1/auth/{refresh,logout} across origins.
  withCredentials: true,
});

api.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Shared in-flight refresh so concurrent 401s trigger exactly one
// /api/v1/auth/refresh call instead of one per failed request.
let refreshPromise: Promise<string> | null = null;

function refreshAccessToken(): Promise<string> {
  if (!refreshPromise) {
    refreshPromise = api
      .post<{ success: boolean; data: LoginResponseData }>("/api/v1/auth/refresh", undefined, {
        headers: { "X-Auth-Request": "1" },
      })
      .then((response) => {
        const { accessToken } = response.data.data;
        setAccessToken(accessToken, true);
        return accessToken;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

function forceLogout(): void {
  clearAccessToken();
  window.dispatchEvent(new Event(AUTH_FORCED_LOGOUT_EVENT));
}

// Public, pre-authentication endpoints — e.g. a 401 from /login means "wrong
// password", not "your session expired". These must never trigger a silent
// refresh attempt, or that unrelated refresh failure (no valid session
// exists yet) overwrites the real error message shown to the user.
const PUBLIC_AUTH_PATHS = [
  "/api/v1/auth/login",
  "/api/v1/auth/register",
  "/api/v1/auth/verify-email",
  "/api/v1/auth/resend-verification",
  "/api/v1/auth/forgot-password",
  "/api/v1/auth/reset-password",
];

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const config = error.config as RetryableRequestConfig | undefined;
    const isAuthRequestCall = config?.headers?.["X-Auth-Request"] !== undefined;
    const isPublicAuthCall = PUBLIC_AUTH_PATHS.some((path) => config?.url?.includes(path));

    if (error.response?.status !== 401 || !config || isAuthRequestCall || isPublicAuthCall) {
      // Either not a 401, a public pre-auth endpoint's own 401 (bad
      // credentials/code — not an expired session), or the refresh/logout
      // call itself (refreshing again here would recurse forever) — just
      // surface the failure as-is.
      if (isAuthRequestCall && error.response?.status === 401) {
        forceLogout();
      }
      return Promise.reject(error);
    }

    if (config._retry) {
      // Already retried once with a fresh token and still unauthorized —
      // the session is dead, not just the access token.
      forceLogout();
      return Promise.reject(error);
    }

    config._retry = true;
    try {
      const accessToken = await refreshAccessToken();
      config.headers.Authorization = `Bearer ${accessToken}`;
      return api(config);
    } catch (refreshError) {
      forceLogout();
      return Promise.reject(refreshError);
    }
  },
);

export default api;
