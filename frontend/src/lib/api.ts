import axios, { AxiosError, type InternalAxiosRequestConfig } from "axios";
import { translateNow } from "@/lib/i18n";
import { authRequired, freshSession, refreshSession } from "@/services/auth";

/** Backend base URL from VITE_API_URL (see .env.example). */
export const API_URL = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, "") || "http://localhost:8000";

export const http = axios.create({ baseURL: `${API_URL}/api`, timeout: 20000 });

// Send the signed-in user's token, renewing it first when it is about to expire.
http.interceptors.request.use(async (config) => {
  const session = await freshSession();
  if (session) config.headers.set("Authorization", `${session.tokenType} ${session.token}`);
  return config;
});

// A 401 means the token was refused: renew it once and retry, otherwise go to the sign-in page.
http.interceptors.response.use(undefined, async (err: unknown) => {
  if (!(err instanceof AxiosError) || err.response?.status !== 401 || !authRequired) throw err;
  const config = err.config as (InternalAxiosRequestConfig & { _retried?: boolean }) | undefined;
  if (config && !config._retried) {
    config._retried = true;
    const session = await refreshSession();
    if (session) {
      config.headers.set("Authorization", `${session.tokenType} ${session.token}`);
      return http.request(config);
    }
  }
  redirectToLogin();
  throw err;
});

function redirectToLogin() {
  const { pathname, search } = window.location;
  if (pathname === "/login" || pathname === "/signup" || pathname === "/reset-password") return;
  window.location.assign(`/login?next=${encodeURIComponent(pathname + search)}`);
}

/** Turn any request failure into a human-readable message. */
export function errorMessage(err: unknown): string {
  if (err instanceof AxiosError) {
    if (!err.response) return translateNow("ui.apiUnreachable", { url: API_URL });
    const detail = (err.response.data as { detail?: unknown })?.detail;
    if (typeof detail === "string") return detail;
    if (Array.isArray(detail)) return detail.map((d: { msg?: string }) => d.msg).join(", ");
    return translateNow("ui.requestFailed", { status: String(err.response.status) });
  }
  return err instanceof Error ? err.message : translateNow("ui.unexpected");
}

export const absoluteUrl = (path: string) => (path.startsWith("http") ? path : `${API_URL}${path}`);
