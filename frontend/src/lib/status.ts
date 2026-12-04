import type { BadgeVariant } from "@/components/ui/primitives";

export const RISK_COLORS = { low: "#10b981", moderate: "#f59e0b", high: "#f97316", critical: "#dc2626" } as const;
export const RISK_LABEL = { low: "Low", moderate: "Moderate", high: "High", critical: "Critical" } as const;
export const RISK_ORDER = ["low", "moderate", "high", "critical"] as const;

export const RISK_BADGE: Record<string, BadgeVariant> = { low: "success", moderate: "warning", high: "danger", critical: "critical" };
export const SEVERITY_BADGE: Record<string, BadgeVariant> = { info: "info", low: "success", moderate: "warning", high: "danger", critical: "critical" };
export const READING_BADGE: Record<string, BadgeVariant> = { normal: "success", warning: "warning", critical: "danger" };
export const DEVICE_BADGE: Record<string, BadgeVariant> = { online: "success", offline: "danger", maintenance: "warning" };
export const SITE_STATUS_BADGE: Record<string, BadgeVariant> = {
  active: "danger", under_inspection: "info", follow_up: "warning", cleaned: "success", resolved: "muted",
};
export const READING_TEXT: Record<string, string> = { normal: "text-emerald-600 dark:text-emerald-400", warning: "text-amber-600 dark:text-amber-400", critical: "text-red-600 dark:text-red-400" };

/** Consistent chart palette (primary green first). */
export const CHART = ["#146c43", "#10b981", "#2563eb", "#f59e0b", "#8b5cf6", "#ef4444", "#0ea5e9", "#84cc16", "#64748b", "#ec4899", "#14b8a6", "#a16207"];
