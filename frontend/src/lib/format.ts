const dhaka = "Asia/Dhaka";

/** 12-hour clock everywhere; English shows "AM"/"PM" in capitals. */
const ampm = (text: string) => text.replace(/\b(am|pm)\b/g, (m) => m.toUpperCase());

export function formatDateTime(iso: string | Date, locale = "en-GB") {
  return ampm(new Date(iso).toLocaleString(locale, { day: "2-digit", month: "short", hour: "numeric", minute: "2-digit", hour12: true, timeZone: dhaka }));
}

export function formatDate(iso: string | Date, locale = "en-GB") {
  return new Date(iso).toLocaleDateString(locale, { day: "2-digit", month: "short", year: "numeric", timeZone: dhaka });
}

export function formatTime(iso: string | Date, seconds = false) {
  return ampm(new Date(iso).toLocaleTimeString("en-GB", { hour: "numeric", minute: "2-digit", second: seconds ? "2-digit" : undefined, hour12: true, timeZone: dhaka }));
}

export function shortDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-GB", { day: "2-digit", month: "short" });
}

export function timeAgo(iso: string | Date, locale = "en-GB") {
  const diff = (Date.now() - new Date(iso).getTime()) / 1000;
  if (locale.startsWith("bn")) {
    if (diff < 45) return "এইমাত্র";
    const rtf = new Intl.RelativeTimeFormat("bn-BD", { numeric: "always" });
    if (diff < 3600) return rtf.format(-Math.round(diff / 60), "minute");
    if (diff < 86400) return rtf.format(-Math.round(diff / 3600), "hour");
    return rtf.format(-Math.round(diff / 86400), "day");
  }
  if (diff < 45) return "just now";
  if (diff < 3600) return `${Math.round(diff / 60)} min ago`;
  if (diff < 86400) return `${Math.round(diff / 3600)} h ago`;
  return `${Math.round(diff / 86400)} d ago`;
}

export function formatBytes(n: number) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / 1024 / 1024).toFixed(2)} MB`;
}

export const pct = (v: number) => `${Math.round(v * 100)}%`;

export function formatValue(v: number | null | undefined, unit?: string) {
  if (v === null || v === undefined) return "—";
  const s = Math.abs(v) >= 1000 ? v.toLocaleString("en-US", { maximumFractionDigits: 0 }) : String(v);
  return unit && unit !== "pH" ? `${s} ${unit}` : s;
}
