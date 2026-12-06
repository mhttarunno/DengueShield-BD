/*
 * Client-side session storage. Only tokens the auth server issues are stored, never a password.
 * "Remember me" chooses localStorage (survives restarts) over sessionStorage (cleared when the browser closes).
 * Components can follow sign-in and sign-out with useSession().
 */
import { useSyncExternalStore } from "react";

const KEY = "dsb-session";

export interface Session {
  token: string;
  tokenType: string;
  savedAt: string;
  /** Used to get a new access token before this one expires (Supabase only). */
  refreshToken?: string;
  /** When the access token expires, in seconds since 1970 (Supabase only). */
  expiresAt?: number;
  email?: string;
  name?: string;
  remember?: boolean;
}

const listeners = new Set<() => void>();
let cachedRaw: string | null | undefined;
let cached: Session | null = null;

function notify() {
  for (const l of listeners) l();
}

export function saveSession(session: Omit<Session, "savedAt">) {
  const remember = session.remember ?? true;
  localStorage.removeItem(KEY);
  sessionStorage.removeItem(KEY);
  const value: Session = { ...session, remember, savedAt: new Date().toISOString() };
  (remember ? localStorage : sessionStorage).setItem(KEY, JSON.stringify(value));
  notify();
}

export function getSession(): Session | null {
  try {
    const raw = localStorage.getItem(KEY) ?? sessionStorage.getItem(KEY);
    if (raw !== cachedRaw) {
      cachedRaw = raw;
      cached = raw ? (JSON.parse(raw) as Session) : null;
    }
    return cached;
  } catch {
    return null;
  }
}

export function clearSession() {
  localStorage.removeItem(KEY);
  sessionStorage.removeItem(KEY);
  notify();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  // Sign-in or sign-out in another tab.
  const onStorage = (e: StorageEvent) => { if (e.key === KEY || e.key === null) listener(); };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** The current session, re-rendering on sign-in and sign-out (also from other tabs). */
export function useSession(): Session | null {
  return useSyncExternalStore(subscribe, getSession, () => null);
}
