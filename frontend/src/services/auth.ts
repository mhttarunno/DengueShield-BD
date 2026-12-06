/*
 * Authentication client with two providers, picked at build time:
 *
 * 1. Supabase Auth, when VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are set (see .env.example).
 *    Talks to Supabase's GoTrue REST API directly, so no extra dependency is needed:
 *      sign up         POST {url}/auth/v1/signup?redirect_to=…              { email, password, data: { full_name, organization } }
 *      sign in         POST {url}/auth/v1/token?grant_type=password         { email, password }
 *      refresh         POST {url}/auth/v1/token?grant_type=refresh_token    { refresh_token }
 *      sign out        POST {url}/auth/v1/logout                             (Authorization: Bearer <access token>)
 *      reset request   POST {url}/auth/v1/recover?redirect_to=…              { email }
 *      new password    PUT  {url}/auth/v1/user                               { password } (Authorization: Bearer <recovery token>)
 *    Links in confirmation and reset emails come back to this site with the session in the URL hash;
 *    consumeAuthRedirect() picks it up.
 *
 * 2. Otherwise the DengueShield backend:
 *      POST /api/auth/login     { username, password }                    ->  { access_token, token_type }
 *      POST /api/auth/register  { full_name, email, password, organization }
 *    The demo backend has no accounts, so a missing endpoint becomes AuthUnavailableError and the UI says so.
 *
 * Only server-issued tokens are stored (lib/session). Nothing is ever faked or hard-coded.
 */
import axios, { AxiosError } from "axios";
import { http } from "@/lib/api";
import { clearSession, getSession, saveSession, type Session } from "@/lib/session";

const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.replace(/\/+$/, "");
const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
export const authProvider: "supabase" | "api" = SUPABASE_URL && SUPABASE_KEY ? "supabase" : "api";
/** Sign-in is required for the dashboard only when a real auth service is configured. */
export const authRequired = authProvider === "supabase";

const supabase = axios.create({
  baseURL: SUPABASE_URL ? `${SUPABASE_URL}/auth/v1` : undefined,
  headers: { apikey: SUPABASE_KEY ?? "", "Content-Type": "application/json" },
  timeout: 15000,
});

export interface LoginRequest { identifier: string; password: string; remember: boolean }
export interface SignupRequest { fullName: string; email: string; password: string; organization?: string }
/** "signed-in": the server returned a session. "confirm-email": the account exists but must be confirmed by email first. */
export type SignupResult = { kind: "signed-in" } | { kind: "confirm-email"; email: string };

interface TokenResponse {
  access_token?: string;
  token_type?: string;
  refresh_token?: string;
  expires_in?: number;
  expires_at?: number;
  user?: { email?: string; user_metadata?: { full_name?: string } };
}

/** Accounts are not enabled: no endpoint, or no auth service configured. */
export class AuthUnavailableError extends Error {}
/** The server rejected the credentials. */
export class InvalidCredentialsError extends Error {}
/** The server refused the request with a reason it explained (e.g. email already registered, weak password). */
export class AuthRequestError extends Error {}
/** Supabase signs in by email only. */
export class EmailRequiredError extends Error {}
/** The account exists but its email address has not been confirmed yet. */
export class EmailNotConfirmedError extends Error {}

/** Human-readable reason from a Supabase or FastAPI error body, if there is one. */
function serverReason(err: AxiosError): string | undefined {
  const d = err.response?.data as Record<string, unknown> | undefined;
  const msg = d?.msg ?? d?.error_description ?? d?.message ?? d?.detail;
  return typeof msg === "string" && msg.trim() ? msg : undefined;
}

function isUnavailable(status: number) {
  return status === 404 || status === 405 || status === 501;
}

/** Where links in Supabase emails should send people back to (must be allowed in Supabase's Redirect URLs). */
function redirectTo(path: string) {
  return `${window.location.origin}${path}`;
}

function toSession(data: TokenResponse, remember: boolean): Omit<Session, "savedAt"> {
  const expiresAt = data.expires_at ?? (data.expires_in ? Math.floor(Date.now() / 1000) + data.expires_in : undefined);
  return {
    token: data.access_token!,
    tokenType: data.token_type ? data.token_type.charAt(0).toUpperCase() + data.token_type.slice(1) : "Bearer",
    refreshToken: data.refresh_token,
    expiresAt,
    email: data.user?.email,
    name: data.user?.user_metadata?.full_name,
    remember,
  };
}

export async function login({ identifier, password, remember }: LoginRequest): Promise<void> {
  try {
    let data: TokenResponse;
    if (authProvider === "supabase") {
      if (!identifier.includes("@")) throw new EmailRequiredError();
      ({ data } = await supabase.post<TokenResponse>("/token?grant_type=password", { email: identifier.trim(), password }));
    } else {
      ({ data } = await http.post<TokenResponse>("/auth/login", { username: identifier.trim(), password }));
    }
    if (!data?.access_token) throw new AuthUnavailableError("Login response did not include a token");
    saveSession(toSession(data, remember));
  } catch (err) {
    if (err instanceof AxiosError && err.response) {
      const status = err.response.status;
      const code = (err.response.data as { error_code?: string } | undefined)?.error_code;
      if (isUnavailable(status)) throw new AuthUnavailableError();
      if (code === "email_not_confirmed") throw new EmailNotConfirmedError();
      if (status === 400 || status === 401 || status === 403 || status === 422) throw new InvalidCredentialsError();
    }
    throw err;
  }
}

export async function signup({ fullName, email, password, organization }: SignupRequest): Promise<SignupResult> {
  const profile = { full_name: fullName.trim(), organization: organization?.trim() || undefined };
  try {
    let data: TokenResponse & { session?: TokenResponse | null };
    if (authProvider === "supabase") {
      ({ data } = await supabase.post("/signup", { email: email.trim(), password, data: profile },
        { params: { redirect_to: redirectTo("/login") } }));
    } else {
      ({ data } = await http.post("/auth/register", { ...profile, email: email.trim(), password }));
    }
    // Supabase returns a session only when email confirmation is turned off; same shape for a backend that signs in on register.
    const tokens = data?.access_token ? data : data?.session?.access_token ? data.session : null;
    if (tokens) {
      saveSession(toSession(tokens, true));
      return { kind: "signed-in" };
    }
    return { kind: "confirm-email", email: email.trim() };
  } catch (err) {
    if (err instanceof AxiosError && err.response) {
      if (isUnavailable(err.response.status)) throw new AuthUnavailableError();
      const reason = serverReason(err);
      if (reason && err.response.status < 500) throw new AuthRequestError(reason);
    }
    throw err;
  }
}

let refreshing: Promise<Session | null> | null = null;

/**
 * Get a new access token with the refresh token. Returns the new session, or null when the
 * session can no longer be renewed (the user is then signed out). Concurrent calls share one request.
 */
export function refreshSession(): Promise<Session | null> {
  if (authProvider !== "supabase") return Promise.resolve(getSession());
  refreshing ??= (async () => {
    const current = getSession();
    if (!current?.refreshToken) {
      if (current) clearSession();
      return null;
    }
    try {
      const { data } = await supabase.post<TokenResponse>("/token?grant_type=refresh_token", { refresh_token: current.refreshToken });
      if (!data?.access_token) throw new Error("no token");
      saveSession({ ...toSession(data, current.remember ?? true), email: data.user?.email ?? current.email, name: data.user?.user_metadata?.full_name ?? current.name });
      return getSession();
    } catch (err) {
      // Only a definite refusal ends the session; a network problem keeps it for the next try.
      if (err instanceof AxiosError && err.response && err.response.status >= 400 && err.response.status < 500) {
        clearSession();
        return null;
      }
      return current;
    } finally {
      refreshing = null;
    }
  })();
  return refreshing;
}

/** A session whose access token is valid for at least another minute, refreshing it if needed. */
export async function freshSession(): Promise<Session | null> {
  const s = getSession();
  if (!s || authProvider !== "supabase" || !s.expiresAt) return s;
  return s.expiresAt - Date.now() / 1000 > 60 ? s : refreshSession();
}

/** Sign out here and, for Supabase, end the session on the server too. */
export async function logout(): Promise<void> {
  const s = getSession();
  clearSession();
  if (authProvider === "supabase" && s) {
    try {
      await supabase.post("/logout", null, { headers: { Authorization: `Bearer ${s.token}` } });
    } catch {
      // Already signed out locally; an expired token on the server is fine.
    }
  }
}

/** Send a password-reset email (Supabase only). Supabase answers the same whether or not the address exists. */
export async function requestPasswordReset(email: string): Promise<void> {
  if (authProvider !== "supabase") throw new AuthUnavailableError();
  try {
    await supabase.post("/recover", { email: email.trim() }, { params: { redirect_to: redirectTo("/reset-password") } });
  } catch (err) {
    if (err instanceof AxiosError && err.response) {
      const reason = serverReason(err);
      if (reason && err.response.status < 500) throw new AuthRequestError(reason);
    }
    throw err;
  }
}

/** Set a new password for the signed-in (or password-recovery) session. */
export async function updatePassword(password: string): Promise<void> {
  const s = await freshSession();
  if (!s) throw new AuthRequestError("Your reset link has expired. Request a new one.");
  try {
    await supabase.put("/user", { password }, { headers: { Authorization: `Bearer ${s.token}` } });
  } catch (err) {
    if (err instanceof AxiosError && err.response) {
      const reason = serverReason(err);
      if (reason && err.response.status < 500) throw new AuthRequestError(reason);
    }
    throw err;
  }
}

export type AuthRedirect =
  | { kind: "none" }
  | { kind: "signed-in"; type: string }
  | { kind: "error"; description: string };

/**
 * Links in Supabase emails (confirm address, reset password) return with the result in the URL hash:
 * "#access_token=…&refresh_token=…&type=signup|recovery" or "#error=…&error_description=…".
 * Saves the session, removes the tokens from the address bar and reports what happened.
 */
export function consumeAuthRedirect(): AuthRedirect {
  if (authProvider !== "supabase") return { kind: "none" };
  const hash = window.location.hash.replace(/^#/, "");
  if (!hash.includes("access_token=") && !hash.includes("error=")) return { kind: "none" };
  const p = new URLSearchParams(hash);
  window.history.replaceState(null, "", window.location.pathname + window.location.search);
  if (p.get("error")) return { kind: "error", description: p.get("error_description") ?? p.get("error") ?? "" };
  const access = p.get("access_token");
  if (!access) return { kind: "none" };
  const payload = decodeJwtPayload(access);
  saveSession(toSession({
    access_token: access,
    token_type: p.get("token_type") ?? undefined,
    refresh_token: p.get("refresh_token") ?? undefined,
    expires_at: Number(p.get("expires_at")) || undefined,
    expires_in: Number(p.get("expires_in")) || undefined,
    user: { email: payload?.email, user_metadata: payload?.user_metadata },
  }, true));
  return { kind: "signed-in", type: p.get("type") ?? "" };
}

/** Read (not verify) a JWT's claims, for display only. The backend verifies every token it receives. */
function decodeJwtPayload(token: string): { email?: string; user_metadata?: { full_name?: string } } | null {
  try {
    const part = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const json = decodeURIComponent(Array.from(atob(part), (c) => `%${c.charCodeAt(0).toString(16).padStart(2, "0")}`).join(""));
    return JSON.parse(json);
  } catch {
    return null;
  }
}
