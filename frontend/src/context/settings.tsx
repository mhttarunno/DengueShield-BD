import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

export type Theme = "light" | "dark" | "system";
export type Language = "en" | "bn";

export interface Settings {
  theme: Theme;
  liveUpdates: boolean;
  refreshSeconds: number;
  sidebarCollapsed: boolean;
  notifyCritical: boolean;
  notifyHigh: boolean;
  notifyDevice: boolean;
  displayName: string;
  language: Language;
}

const DEFAULTS: Settings = {
  theme: "light",
  liveUpdates: true,
  refreshSeconds: 5,
  sidebarCollapsed: false,
  notifyCritical: true,
  notifyHigh: true,
  notifyDevice: true,
  displayName: "Demo Health Officer",
  language: "en",
};

const KEY = "dsb-settings";

interface Ctx {
  settings: Settings;
  update: (patch: Partial<Settings>) => void;
  reset: () => void;
  isDark: boolean;
}

const SettingsContext = createContext<Ctx | null>(null);

function load(): Settings {
  try {
    const saved = { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || "{}") } as Settings;
    if (saved.language !== "en" && saved.language !== "bn") saved.language = "en";
    return saved;
  } catch {
    return DEFAULTS;
  }
}

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(load);
  const [systemDark, setSystemDark] = useState(() => window.matchMedia("(prefers-color-scheme: dark)").matches);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const fn = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener("change", fn);
    return () => mq.removeEventListener("change", fn);
  }, []);

  const isDark = settings.theme === "dark" || (settings.theme === "system" && systemDark);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", isDark);
  }, [isDark]);

  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(settings));
  }, [settings]);

  useEffect(() => {
    document.documentElement.lang = settings.language;
  }, [settings.language]);

  const update = useCallback((patch: Partial<Settings>) => setSettings((s) => ({ ...s, ...patch })), []);
  const reset = useCallback(() => setSettings(DEFAULTS), []);
  const value = useMemo(() => ({ settings, update, reset, isDark }), [settings, update, reset, isDark]);

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error("useSettings must be used inside SettingsProvider");
  return ctx;
}
