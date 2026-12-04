/* Reusable presentation components shared across pages. */
import { motion } from "motion/react";
import { AlertTriangle, ArrowDownRight, ArrowUpRight, FlaskConical, Inbox, Info, Loader2, Minus, RefreshCw } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle, Skeleton } from "@/components/ui/primitives";
import { Tooltip } from "@/components/ui/overlays";
import { errorMessage } from "@/lib/api";
import { DEVICE_BADGE, READING_BADGE, RISK_BADGE, RISK_LABEL, SEVERITY_BADGE, SITE_STATUS_BADGE } from "@/lib/status";
import { cn, titleCase } from "@/lib/utils";

export function PageHeader({ title, description, actions, demo = true }: { title: string; description?: string; actions?: ReactNode; demo?: boolean }) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
          {demo && <DemoBadge />}
        </div>
        {description && <p className="mt-1 max-w-3xl text-sm text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function DemoBadge({ label = "DEMO DATA" }: { label?: string }) {
  return (
    <Tooltip content="All values are simulated for demonstration. No real devices, ML models or surveillance data are connected yet.">
      <span className="inline-flex cursor-help items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-[10px] font-bold tracking-wider text-amber-800 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-300">
        <FlaskConical className="size-3" /> {label}
      </span>
    </Tooltip>
  );
}

export function InfoTip({ text, className }: { text: ReactNode; className?: string }) {
  return (
    <Tooltip content={text}>
      <button type="button" aria-label="More information" className={cn("inline-flex text-muted-foreground hover:text-foreground", className)}>
        <Info className="size-3.5" />
      </button>
    </Tooltip>
  );
}

export const RiskBadge = ({ level, score }: { level: string; score?: number }) => (
  <Badge variant={RISK_BADGE[level] ?? "muted"}>
    {RISK_LABEL[level as keyof typeof RISK_LABEL] ?? level}
    {score !== undefined && <span className="opacity-80">· {Math.round(score)}</span>}
  </Badge>
);
export const SeverityBadge = ({ severity }: { severity: string }) => <Badge variant={SEVERITY_BADGE[severity] ?? "muted"}>{titleCase(severity)}</Badge>;
export const ReadingBadge = ({ status }: { status: string }) => <Badge variant={READING_BADGE[status] ?? "muted"}>{titleCase(status)}</Badge>;
export const SiteStatusBadge = ({ status }: { status: string }) => <Badge variant={SITE_STATUS_BADGE[status] ?? "muted"}>{titleCase(status)}</Badge>;
export function DeviceStatusBadge({ status }: { status: string }) {
  return (
    <Badge variant={DEVICE_BADGE[status] ?? "muted"}>
      <span className={cn("size-1.5 rounded-full", status === "online" ? "bg-emerald-500 animate-pulse" : status === "offline" ? "bg-red-500" : "bg-amber-500")} />
      {titleCase(status)}
    </Badge>
  );
}

export function ChartCard({ title, description, info, children, actions, className }: {
  title: string; description?: string; info?: string; children: ReactNode; actions?: ReactNode; className?: string;
}) {
  return (
    <Card className={cn("flex flex-col", className)}>
      <CardHeader className="flex-row items-start justify-between gap-2">
        <div>
          <CardTitle className="flex items-center gap-1.5">{title}{info && <InfoTip text={info} />}</CardTitle>
          {description && <CardDescription className="mt-1">{description}</CardDescription>}
        </div>
        {actions}
      </CardHeader>
      <CardContent className="flex-1">{children}</CardContent>
    </Card>
  );
}

export function TrendIndicator({ value, previous, invert = false }: { value: number; previous: number | null; invert?: boolean }) {
  if (previous === null || previous === undefined) return <span className="text-xs text-muted-foreground">Current</span>;
  const diff = value - previous;
  const pctChange = previous === 0 ? (diff === 0 ? 0 : 100) : Math.round((diff / previous) * 100);
  const good = invert ? diff > 0 : diff < 0;
  const Icon = diff === 0 ? Minus : diff > 0 ? ArrowUpRight : ArrowDownRight;
  return (
    <span className={cn("inline-flex items-center gap-0.5 text-xs font-medium", diff === 0 ? "text-muted-foreground" : good ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400")}>
      <Icon className="size-3.5" />
      {diff === 0 ? "No change" : `${diff > 0 ? "+" : ""}${pctChange}%`}
      <span className="ml-1 font-normal text-muted-foreground">vs prev.</span>
    </span>
  );
}

export function StatCard({ label, value, icon, explanation, tone = "green", previous, invert, unit, index = 0 }: {
  label: string; value: number | string; icon: ReactNode; explanation?: string; tone?: "green" | "amber" | "red" | "blue" | "slate";
  previous?: number | null; invert?: boolean; unit?: string; index?: number;
}) {
  const tones = {
    green: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300",
    amber: "bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300",
    red: "bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300",
    blue: "bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300",
    slate: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
  };
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.03 }}>
      <Card className="h-full p-4 transition-shadow hover:shadow-md">
        <div className="flex items-start justify-between gap-2">
          <p className="text-sm font-medium text-muted-foreground">{label}</p>
          <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-lg [&_svg]:size-[18px]", tones[tone])}>{icon}</span>
        </div>
        <p className="mt-1 text-2xl font-semibold tabular-nums">
          {value}
          {unit && <span className="ml-1 text-sm font-normal text-muted-foreground">{unit}</span>}
        </p>
        {typeof value === "number" && previous !== undefined && <TrendIndicator value={value} previous={previous} invert={invert} />}
        {explanation && <p className="mt-1.5 text-xs leading-snug text-muted-foreground">{explanation}</p>}
      </Card>
    </motion.div>
  );
}

export function LoadingState({ label = "Loading data…", rows = 3 }: { label?: string; rows?: number }) {
  return (
    <div className="space-y-3" role="status" aria-live="polite">
      <p className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" /> {label}</p>
      {Array.from({ length: rows }).map((_, i) => <Skeleton key={i} className="h-24 w-full" />)}
    </div>
  );
}

export function GridSkeleton({ count = 8, className = "h-32" }: { count?: number; className?: string }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {Array.from({ length: count }).map((_, i) => <Skeleton key={i} className={className} />)}
    </div>
  );
}

export function ErrorState({ error, onRetry, title = "Couldn't load data" }: { error: unknown; onRetry?: () => void; title?: string }) {
  return (
    <Card className="border-red-200 dark:border-red-900">
      <CardContent className="flex flex-col items-center gap-3 p-8 text-center">
        <span className="flex size-12 items-center justify-center rounded-full bg-red-50 text-red-600 dark:bg-red-950"><AlertTriangle className="size-6" /></span>
        <div>
          <p className="font-semibold">{title}</p>
          <p className="mt-1 max-w-md text-sm text-muted-foreground">{errorMessage(error)}</p>
        </div>
        {onRetry && <Button variant="outline" size="sm" onClick={onRetry}><RefreshCw /> Try again</Button>}
      </CardContent>
    </Card>
  );
}

export function EmptyState({ title, description, action, icon }: { title: string; description?: string; action?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed p-10 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">{icon ?? <Inbox className="size-6" />}</span>
      <p className="font-medium">{title}</p>
      {description && <p className="max-w-sm text-sm text-muted-foreground">{description}</p>}
      {action}
    </div>
  );
}

export function Notice({ children, tone = "amber", icon }: { children: ReactNode; tone?: "amber" | "blue" | "green" | "red"; icon?: ReactNode }) {
  const tones = {
    amber: "border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900 dark:bg-amber-950/50 dark:text-amber-200",
    blue: "border-blue-200 bg-blue-50 text-blue-900 dark:border-blue-900 dark:bg-blue-950/50 dark:text-blue-200",
    green: "border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200",
    red: "border-red-200 bg-red-50 text-red-900 dark:border-red-900 dark:bg-red-950/50 dark:text-red-200",
  };
  return (
    <div className={cn("flex gap-2.5 rounded-lg border px-4 py-3 text-sm [&>svg]:mt-0.5 [&>svg]:size-4 [&>svg]:shrink-0", tones[tone])}>
      {icon ?? <Info />}
      <div className="min-w-0">{children}</div>
    </div>
  );
}

export function KeyValue({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3 py-1.5 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="text-right font-medium">{value}</span>
    </div>
  );
}
