/*
 * Authentication client with two providers, picked at build time:
 *
 * 1. Supabase Auth, when VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are set (see .env.example).
 *    Talks to Supabase's GoTrue REST API directly, so no extra dependency is needed:
 *      sign up  POST {url}/auth/v1/signup                       { email, password, data: { full_name, organization } }
 *      sign in  POST {url}/auth/v1/token?grant_type=password    { email, password }
 *    If you later add @supabase/supabase-js, swap the two calls for supabase.auth.signUp / signInWithPassword.
 *
 * 2. Otherwise the DengueShield backend:
 *      POST /api/auth/login     { username, password }                    ->  { access_token, token_type }
 *      POST /api/auth/register  { full_name, email, password, organization }
 *    The demo backend has no accounts yet, so a missing endpoint becomes AuthUnavailableError and the UI says so.
 *
 * Only server-issued tokens are stored (lib/session). Nothing is ever faked or hard-coded.
 */
import axios, { AxiosError } from "axios";
import { http } from "@/lib/api";
import { saveSession } from "@/lib/session";

const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.replace(/\/+$/, "");
const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
export const authProvider: "supabase" | "api" = SUPABASE_URL && SUPABASE_KEY ? "supabase" : "api";

const supabase = axios.create({
  baseURL: SUPABASE_URL ? `${SUPABASE_URL}/auth/v1` : undefined,
  headers: { apikey: SUPABASE_KEY ?? "", "Content-Type": "application/json" },
  timeout: 15000,
});

export interface LoginRequest { identifier: string; password: string; remember: boolean }
export interface SignupRequest { fullName: string; email: string; password: string; organization?: string }
/** "signed-in": the server returned a session. "confirm-email": the account exists but must be confirmed by email first. */
export type SignupResult = { kind: "signed-in" } | { kind: "confirm-email"; email: string };

interface TokenResponse { access_token?: string; token_type?: string }

/** Accounts are not enabled: no endpoint, or no auth service configured. */
export class AuthUnavailableError extends Error {}
/** The server rejected the credentials. */
export class InvalidCredentialsError extends Error {}
/** The server refused the request with a reason it explained (e.g. email already registered, weak password). */
export class AuthRequestError extends Error {}
/** Supabase signs in by email only. */
export class EmailRequiredError extends Error {}

/** Human-readable reason from a Supabase or FastAPI error body, if there is one. */
function serverReason(err: AxiosError): string | undefined {
  const d = err.response?.data as Record<string, unknown> | undefined;
  const msg = d?.msg ?? d?.error_description ?? d?.message ?? d?.detail;
  return typeof msg === "string" && msg.trim() ? msg : undefined;
}

function isUnavailable(status: number) {
  return status === 404 || status === 405 || status === 501;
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
    saveSession(data.access_token, data.token_type ?? "Bearer", remember);
  } catch (err) {
    if (err instanceof AxiosError && err.response) {
      const status = err.response.status;
      if (isUnavailable(status)) throw new AuthUnavailableError();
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
      ({ data } = await supabase.post("/signup", { email: email.trim(), password, data: profile }));
    } else {
      ({ data } = await http.post("/auth/register", { ...profile, email: email.trim(), password }));
    }
    // Supabase returns a session only when email confirmation is turned off; same shape for a backend that signs in on register.
    const token = data?.access_token ?? data?.session?.access_token;
    if (token) {
      saveSession(token, data.token_type ?? data.session?.token_type ?? "Bearer", true);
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
