import axios, { AxiosError } from "axios";
import { translateNow } from "@/lib/i18n";
import { getSession } from "@/lib/session";

/** Backend base URL from VITE_API_URL (see .env.example). */
export const API_URL = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, "") || "http://localhost:8000";

export const http = axios.create({ baseURL: `${API_URL}/api`, timeout: 20000 });

// Send the server-issued token, if there is one. With no authentication on the backend yet, there never is.
http.interceptors.request.use((config) => {
  const session = getSession();
  if (session) config.headers.set("Authorization", `${session.tokenType} ${session.token}`);
  return config;
});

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
