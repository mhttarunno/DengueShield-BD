/* Shared chart styling and building blocks so every Recharts chart looks and behaves the same. */
import { motion } from "motion/react";
import { useId, type ReactNode } from "react";
import { BarChart3 } from "lucide-react";
import { Skeleton } from "@/components/ui/primitives";
import { useTranslation } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/** Series palette: brand green first, then hues that stay distinguishable in light and dark themes. */
export const SERIES = {
  primary: "#146c43",
  teal: "#0d9488",
  blue: "#2563eb",
  amber: "#d97706",
  red: "#dc2626",
  violet: "#7c3aed",
  slate: "#64748b",
} as const;

export const axisProps = { fontSize: 11, stroke: "var(--muted-foreground)", tickLine: false, axisLine: false } as const;
export const gridProps = { strokeDasharray: "3 3", stroke: "var(--border)", vertical: false } as const;
export const tooltipProps = {
  contentStyle: {
    background: "var(--card)", border: "1px solid var(--border)", borderRadius: 10, fontSize: 12,
    boxShadow: "0 8px 24px -12px rgba(0,0,0,.25)", padding: "8px 10px",
  },
  labelStyle: { color: "var(--muted-foreground)", marginBottom: 4 },
  itemStyle: { padding: 0 },
  cursor: { fill: "var(--muted)", opacity: 0.6 },
} as const;

/** Compact segmented control (e.g. 7 / 30 / 90 days). Every option changes the data it controls. */
export function RangeFilter<T extends string | number>({ value, options, onChange, label, className }: {
  value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; label: string; className?: string;
}) {
  const id = useId();
  return (
    <div role="radiogroup" aria-label={label} className={cn("inline-flex shrink-0 items-center rounded-lg bg-muted p-0.5 text-xs font-medium ring-1 ring-inset ring-border/70", className)}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button key={String(o.value)} type="button" role="radio" aria-checked={active} onClick={() => onChange(o.value)}
            className={cn("touch-hit cursor-pointer whitespace-nowrap rounded-md px-2.5 py-1 transition-colors pointer-coarse:px-3.5 pointer-coarse:py-3", active ? "text-foreground" : "text-muted-foreground hover:text-foreground")}>
            {active && <motion.span layoutId={`range-${id}`} className="absolute inset-0 rounded-md bg-card shadow-sm" transition={{ type: "spring", bounce: 0.15, duration: 0.35 }} />}
            <span className="relative">{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}

/**
 * Wraps a chart with consistent loading, empty and fade-in behaviour.
 * `fill`: `height` becomes a minimum and the chart grows into any spare height of its card
 * (e.g. when a grid row is stretched by a taller neighbour), instead of leaving blank space.
 */
export function ChartBody({ loading, empty, height = 260, fill, children, emptyText }: {
  loading?: boolean; empty?: boolean; height?: number; fill?: boolean; children: ReactNode; emptyText?: string;
}) {
  const { t } = useTranslation();
  let body: ReactNode;
  if (loading) body = <Skeleton className="size-full" />;
  else if (empty) {
    body = (
      <div className="flex size-full flex-col items-center justify-center gap-2 rounded-lg border border-dashed text-sm text-muted-foreground">
        <BarChart3 className="size-5" />
        {emptyText ?? t("charts.noData")}
      </div>
    );
  } else {
    body = (
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25 }} className="size-full">
        {children}
      </motion.div>
    );
  }
  if (!fill) return <div style={{ height }} className="w-full">{body}</div>;
  // Absolute inner box: the chart measures the flexible slot without feeding its own size back into it.
  return (
    <div style={{ minHeight: height }} className="relative w-full flex-1">
      <div className="absolute inset-0">{body}</div>
    </div>
  );
}

/** Small legend that matches the series colours (Recharts' legend is hard to style consistently). */
export function Legend({ items }: { items: { label: string; color: string; dashed?: boolean }[] }) {
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
      {items.map((i) => (
        <span key={i.label} className="inline-flex items-center gap-1.5">
          <span className={cn("h-0.5 w-3.5 rounded-full", i.dashed && "border-t-2 border-dashed bg-transparent")} style={i.dashed ? { borderColor: i.color } : { background: i.color, height: 3 }} />
          {i.label}
        </span>
      ))}
    </div>
  );
}
