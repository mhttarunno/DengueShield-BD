/*
 * Client-side session storage for when the backend gains authentication.
 * Only a token the server issues is ever stored, never a password. "Remember me" chooses localStorage
 * (survives restarts) over sessionStorage (cleared when the browser closes).
 */
const KEY = "dsb-session";

export interface Session { token: string; tokenType: string; savedAt: string }

export function saveSession(token: string, tokenType: string, remember: boolean) {
  clearSession();
  const value: Session = { token, tokenType, savedAt: new Date().toISOString() };
  (remember ? localStorage : sessionStorage).setItem(KEY, JSON.stringify(value));
}

export function getSession(): Session | null {
  try {
    const raw = localStorage.getItem(KEY) ?? sessionStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Session) : null;
  } catch {
    return null;
  }
}

export function clearSession() {
  localStorage.removeItem(KEY);
  sessionStorage.removeItem(KEY);
}
