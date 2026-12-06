/* Reusable presentation components shared across pages. */
import { animate, motion, useReducedMotion } from "motion/react";
import { AlertTriangle, ArrowDownRight, ArrowUpRight, Bot, ChevronRight, ClipboardCheck, Cpu, FlaskConical, Inbox, Info, Loader2, Megaphone, Minus, Phone, RefreshCw, ShieldCheck, UserCheck } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { NAV, groupLabel, navLabel } from "@/components/layout/nav";
import { Button } from "@/components/ui/button";
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle, Skeleton } from "@/components/ui/primitives";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, Tooltip } from "@/components/ui/overlays";
import { errorMessage } from "@/lib/api";
import { useTranslation } from "@/lib/i18n";
import { DEVICE_BADGE, READING_BADGE, RISK_BADGE, SEVERITY_BADGE, SITE_STATUS_BADGE } from "@/lib/status";
import { cn, titleCase } from "@/lib/utils";

/** Section › page breadcrumb derived from the navigation, so it never drifts from the sidebar. */
function Breadcrumb() {
  const { pathname } = useLocation();
  const { t } = useTranslation();
  if (pathname === "/") return null;
  const group = NAV.find((g) => g.items.some((i) => i.to !== "/" && (pathname === i.to || pathname.startsWith(i.to + "/"))));
  const item = group?.items.find((i) => pathname === i.to || pathname.startsWith(i.to + "/"));
  if (!group || !item) return null;
  const nested = pathname !== item.to;
  return (
    <nav aria-label={t("ui.breadcrumb")} className="mb-1.5 flex items-center gap-1 text-xs text-muted-foreground">
      <span>{t(groupLabel(group))}</span>
      <ChevronRight className="size-3" />
      {nested ? <Link to={item.to} className="touch-hit hover:text-foreground hover:underline">{t(navLabel(item))}</Link> : <span aria-current="page">{t(navLabel(item))}</span>}
      {nested && <><ChevronRight className="size-3" /><span aria-current="page">{t("nav.deviceDetails")}</span></>}
    </nav>
  );
}

export function PageHeader({ title, description, actions, demo = true, meta }: { title: string; description?: string; actions?: ReactNode; demo?: boolean; meta?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <Breadcrumb />
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-fluid-title font-semibold tracking-tight text-balance">{title}</h1>
          {demo && <DemoBadge />}
        </div>
        {description && <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-muted-foreground">{description}</p>}
        {meta && <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">{meta}</div>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function DemoBadge({ label }: { label?: string }) {
  const { t } = useTranslation();
  return (
    <Tooltip content={t("common.demoTooltip")}>
      <span className="inline-flex cursor-help items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-[10px] font-bold tracking-wider text-amber-800 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-300">
        <FlaskConical className="size-3" /> {label ?? t("common.demoData")}
      </span>
    </Tooltip>
  );
}

/** Labels one record as Demo (simulated, never saved) or Real (entered in the app and saved). */
export function OriginBadge({ demo, className }: { demo?: boolean; className?: string }) {
  const { t } = useTranslation();
  return (
    <Tooltip content={t(demo ? "common.originDemoTip" : "common.originRealTip")}>
      <span className={cn(
        "inline-flex shrink-0 cursor-help items-center gap-1 rounded-full border px-1.5 py-px text-[10px] font-semibold uppercase tracking-wide",
        demo
          ? "border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-300"
          : "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-300",
        className,
      )}>
        {demo ? <FlaskConical className="size-3" /> : <ShieldCheck className="size-3" />}
        {t(demo ? "common.originDemo" : "common.originReal")}
      </span>
    </Tooltip>
  );
}

export function InfoTip({ text, className }: { text: ReactNode; className?: string }) {
  const { t } = useTranslation();
  return (
    <Tooltip content={text} tapToOpen>
      <button type="button" aria-label={t("common.moreInfo")} className={cn("touch-hit inline-flex cursor-pointer rounded-sm text-muted-foreground hover:text-foreground", className)}>
        <Info className="size-3.5" />
      </button>
    </Tooltip>
  );
}

export function RiskBadge({ level, score }: { level: string; score?: number }) {
  const { tx, num } = useTranslation();
  return (
    <Badge variant={RISK_BADGE[level] ?? "muted"}>
      {tx(`risk.${level}`, titleCase(level))}
      {score !== undefined && <span className="opacity-80">· {num(Math.round(score))}</span>}
    </Badge>
  );
}
export function SeverityBadge({ severity }: { severity: string }) {
  const { tx } = useTranslation();
  return <Badge variant={SEVERITY_BADGE[severity] ?? "muted"}>{tx(`risk.${severity}`, titleCase(severity))}</Badge>;
}
export function ReadingBadge({ status }: { status: string }) {
  const { tx } = useTranslation();
  return <Badge variant={READING_BADGE[status] ?? "muted"}>{tx(`readingStatus.${status}`, titleCase(status))}</Badge>;
}
export function SiteStatusBadge({ status }: { status: string }) {
  const { tx } = useTranslation();
  return <Badge variant={SITE_STATUS_BADGE[status] ?? "muted"}>{tx(`siteStatus.${status}`, titleCase(status))}</Badge>;
}

const SOURCE_META: Record<string, { icon: ReactNode; className: string }> = {
  citizen_report: { icon: <Megaphone />, className: "border-violet-300 bg-violet-50 text-violet-800 dark:border-violet-800 dark:bg-violet-950 dark:text-violet-200" },
  iot_detected: { icon: <Cpu />, className: "border-blue-200 bg-blue-50 text-blue-800 dark:border-blue-900 dark:bg-blue-950 dark:text-blue-200" },
  ai_detected: { icon: <Bot />, className: "border-teal-200 bg-teal-50 text-teal-800 dark:border-teal-900 dark:bg-teal-950 dark:text-teal-200" },
  manual: { icon: <ClipboardCheck />, className: "border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200" },
};

/** How a site entered the system: citizen report, IoT sensors, AI image analysis or manual registration. */
export function SourceBadge({ source }: { source: string }) {
  const { tx } = useTranslation();
  const meta = SOURCE_META[source] ?? SOURCE_META.manual;
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium [&_svg]:size-3", meta.className)}>
      {meta.icon} {tx(`source.${source}`, titleCase(source))}
    </span>
  );
}

const VERIFY_BADGE: Record<string, "warning" | "info" | "success" | "muted"> = { pending: "warning", under_review: "info", verified: "success", rejected: "muted" };
export function VerificationBadge({ status }: { status: string }) {
  const { tx } = useTranslation();
  return <Badge variant={VERIFY_BADGE[status] ?? "muted"}>{status === "verified" && <UserCheck />}{tx(`verification.${status}`, titleCase(status))}</Badge>;
}

export function AIStatusBadge({ status }: { status: string }) {
  const { tx } = useTranslation();
  const variant = status === "completed" ? "info" : status === "not_requested" ? "muted" : "warning";
  return <Badge variant={variant}><Bot /> {tx(`aiStatus.${status}`, titleCase(status))}</Badge>;
}

/** Bangladesh emergency contacts and dengue warning signs (999 and 16263). */
export function EmergencyCard({ compact = false, className }: { compact?: boolean; className?: string }) {
  const { t } = useTranslation();
  return (
    <Card className={cn("border-red-200 dark:border-red-900", className)}>
      <CardHeader className={compact ? "pb-2" : undefined}>
        <CardTitle className="flex items-center gap-2 text-red-700 dark:text-red-300"><AlertTriangle className="size-4" /> {t("emergency.title")}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2 text-sm">
        {!compact && (
          <>
            <p className="text-muted-foreground">{t("emergency.intro")}</p>
            <ul className="list-disc space-y-0.5 pl-4 text-muted-foreground">
              <li>{t("emergency.s1")}</li>
              <li>{t("emergency.s2")}</li>
              <li>{t("emergency.s3")}</li>
              <li>{t("emergency.s4")}</li>
            </ul>
          </>
        )}
        <div className="grid grid-cols-1 gap-1.5">
          {([["999", "emergency.n999"], ["16263", "emergency.n16263"]] as const).map(([n, label]) => (
            <a key={n} href={`tel:${n}`} aria-label={t("emergency.call", { number: n })}
              className="flex items-center gap-2 rounded-lg bg-red-50 px-3 py-2 text-xs transition-colors pointer-coarse:min-h-11 hover:bg-red-100 dark:bg-red-950/50 dark:hover:bg-red-950">
              <Phone className="size-3.5 shrink-0 text-red-600 dark:text-red-300" />
              <b className="text-base tabular-nums text-red-700 dark:text-red-300">{n}</b>
              <span className="min-w-0 text-red-900 dark:text-red-200">{t(label)}</span>
            </a>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

export function DeviceStatusBadge({ status }: { status: string }) {
  const { tx } = useTranslation();
  return (
    <Badge variant={DEVICE_BADGE[status] ?? "muted"}>
      <span className={cn("size-1.5 rounded-full", status === "online" ? "bg-emerald-500 animate-pulse" : status === "offline" ? "bg-red-500" : "bg-amber-500")} />
      {tx(`deviceStatus.${status}`, titleCase(status))}
    </Badge>
  );
}

export function ChartCard({ title, description, info, children, actions, className }: {
  title: string; description?: string; info?: string; children: ReactNode; actions?: ReactNode; className?: string;
}) {
  return (
    <Card className={cn("flex min-w-0 flex-col", className)}>
      <CardHeader className="flex-row flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <CardTitle className="flex items-center gap-1.5">{title}{info && <InfoTip text={info} />}</CardTitle>
          {description && <CardDescription className="mt-1">{description}</CardDescription>}
        </div>
        {actions}
      </CardHeader>
      <CardContent className="flex flex-1 flex-col">{children}</CardContent>
    </Card>
  );
}

export function TrendIndicator({ value, previous, invert = false }: { value: number; previous: number | null; invert?: boolean }) {
  const { t, num } = useTranslation();
  if (previous === null || previous === undefined) return <span className="text-xs text-muted-foreground">{t("common.current")}</span>;
  const diff = value - previous;
  const pctChange = previous === 0 ? (diff === 0 ? 0 : 100) : Math.round((diff / previous) * 100);
  const good = invert ? diff > 0 : diff < 0;
  const Icon = diff === 0 ? Minus : diff > 0 ? ArrowUpRight : ArrowDownRight;
  return (
    <span className={cn("inline-flex items-center gap-0.5 text-xs font-medium", diff === 0 ? "text-muted-foreground" : good ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400")}>
      <Icon className="size-3.5" />
      {diff === 0 ? t("common.noChange") : `${diff > 0 ? "+" : ""}${num(pctChange)}%`}
      <span className="ml-1 font-normal text-muted-foreground">{t("common.vsPrev")}</span>
    </span>
  );
}

/** Counts up to a value (once per change). Screen readers get the final value only. */
export function AnimatedNumber({ value, decimals }: { value: number; decimals?: number }) {
  const { num } = useTranslation();
  const reduce = useReducedMotion();
  const places = decimals ?? (Number.isInteger(value) ? 0 : 1);
  const [shown, setShown] = useState(reduce ? value : 0);
  const from = useRef(reduce ? value : 0);
  useEffect(() => {
    if (reduce) {
      setShown(value);
      from.current = value;
      return;
    }
    const controls = animate(from.current, value, { duration: 0.8, ease: [0.16, 1, 0.3, 1], onUpdate: setShown });
    from.current = value;
    return () => controls.stop();
  }, [value, reduce]);
  return (
    <span className="relative">
      <span aria-hidden>{num(Number(shown.toFixed(places)))}</span>
      <span className="sr-only">{num(value)}</span>
    </span>
  );
}

const STAT_TONES = {
  green: "bg-gradient-to-br from-emerald-50 to-emerald-100 text-emerald-700 ring-emerald-600/10 dark:from-emerald-950 dark:to-emerald-900/60 dark:text-emerald-300 dark:ring-emerald-400/15",
  amber: "bg-gradient-to-br from-amber-50 to-amber-100 text-amber-700 ring-amber-600/10 dark:from-amber-950 dark:to-amber-900/60 dark:text-amber-300 dark:ring-amber-400/15",
  red: "bg-gradient-to-br from-red-50 to-red-100 text-red-700 ring-red-600/10 dark:from-red-950 dark:to-red-900/60 dark:text-red-300 dark:ring-red-400/15",
  blue: "bg-gradient-to-br from-blue-50 to-blue-100 text-blue-700 ring-blue-600/10 dark:from-blue-950 dark:to-blue-900/60 dark:text-blue-300 dark:ring-blue-400/15",
  violet: "bg-gradient-to-br from-violet-50 to-violet-100 text-violet-700 ring-violet-600/10 dark:from-violet-950 dark:to-violet-900/60 dark:text-violet-300 dark:ring-violet-400/15",
  slate: "bg-gradient-to-br from-slate-50 to-slate-100 text-slate-700 ring-slate-600/10 dark:from-slate-900 dark:to-slate-800 dark:text-slate-300 dark:ring-slate-400/15",
};
/** A faint wash of the tone in the card's top-right corner, so a row of KPIs reads at a glance. */
const STAT_WASH = {
  green: "rgba(16,185,129,0.10)", amber: "rgba(245,158,11,0.11)", red: "rgba(239,68,68,0.09)",
  blue: "rgba(59,130,246,0.10)", violet: "rgba(139,92,246,0.10)", slate: "rgba(100,116,139,0.08)",
};

/**
 * KPI card. A trend is shown only when the API supplies a previous value; `href` makes the whole card a link
 * to the records behind the number; `footer` holds secondary context (e.g. "of 14 devices").
 */
export function StatCard({ label, value, icon, explanation, tone = "green", previous, invert, unit, index = 0, href, footer, compact = false }: {
  label: string; value: number | string; icon: ReactNode; explanation?: string; tone?: keyof typeof STAT_TONES;
  previous?: number | null; invert?: boolean; unit?: string; index?: number; href?: string; footer?: ReactNode; compact?: boolean;
}) {
  const body = (
    <Card className={cn("relative h-full overflow-hidden", compact ? "p-3.5" : "p-4", href && "ds-lift hover:border-primary/30")}
      style={{ backgroundImage: `radial-gradient(12rem 7rem at 100% 0%, ${STAT_WASH[tone]}, transparent 70%)` }}>
      <div className="flex items-start justify-between gap-2">
        <p className={cn("font-medium text-muted-foreground", compact ? "text-xs" : "text-sm")}>{label}</p>
        <span className={cn("flex shrink-0 items-center justify-center rounded-lg ring-1 ring-inset", compact ? "size-7 [&_svg]:size-4" : "size-9 [&_svg]:size-[18px]", STAT_TONES[tone])}>{icon}</span>
      </div>
      <p className={cn("mt-1 font-semibold tabular-nums tracking-tight", compact ? "text-xl" : "text-fluid-stat")}>
        {typeof value === "number" ? <AnimatedNumber value={value} /> : value}
        {unit && <span className="ml-1 text-sm font-normal text-muted-foreground">{unit}</span>}
      </p>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
        {typeof value === "number" && previous !== undefined && previous !== null && <TrendIndicator value={value} previous={previous} invert={invert} />}
        {footer && <span className="text-xs text-muted-foreground">{footer}</span>}
      </div>
      {explanation && <p className="mt-1.5 text-xs leading-snug text-muted-foreground">{explanation}</p>}
    </Card>
  );
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(index, 8) * 0.03, duration: 0.25 }} className="min-w-0">
      {href ? <Link to={href} className="block h-full rounded-xl focus-visible:outline-2 focus-visible:outline-ring">{body}</Link> : body}
    </motion.div>
  );
}

export function LoadingState({ label, rows = 3 }: { label?: string; rows?: number }) {
  const { t } = useTranslation();
  return (
    <div className="space-y-3" role="status" aria-live="polite">
      <p className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" /> {label ?? t("common.loading")}</p>
      {Array.from({ length: rows }).map((_, i) => <Skeleton key={i} className="h-24 w-full" />)}
    </div>
  );
}

export function GridSkeleton({ count = 8, className = "h-32" }: { count?: number; className?: string }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {Array.from({ length: count }).map((_, i) => <Skeleton key={i} className={className} />)}
    </div>
  );
}

export function ErrorState({ error, onRetry, title }: { error: unknown; onRetry?: () => void; title?: string }) {
  const { t } = useTranslation();
  return (
    <Card className="border-red-200 dark:border-red-900">
      <CardContent className="flex flex-col items-center gap-3 p-8 text-center">
        <span className="flex size-14 items-center justify-center rounded-2xl bg-gradient-to-br from-red-50 to-red-100 text-red-600 ring-1 ring-inset ring-red-600/10 dark:from-red-950 dark:to-red-900/50 dark:text-red-300"><AlertTriangle className="size-6" /></span>
        <div>
          <p className="font-semibold">{title ?? t("common.errorTitle")}</p>
          <p className="mt-1 max-w-md text-sm text-muted-foreground">{errorMessage(error)}</p>
        </div>
        {onRetry && <Button variant="outline" size="sm" onClick={onRetry}><RefreshCw /> {t("common.retry")}</Button>}
      </CardContent>
    </Card>
  );
}

export function EmptyState({ title, description, action, icon }: { title: string; description?: string; action?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed bg-card/50 p-10 text-center">
      <span className="bg-brand-soft flex size-14 items-center justify-center rounded-2xl text-primary ring-1 ring-inset ring-primary/10 dark:text-emerald-300">{icon ?? <Inbox className="size-6" />}</span>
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

/** Accessible confirmation for destructive or irreversible actions (replaces window.confirm). */
export function ConfirmDialog({ open, onOpenChange, title, description, confirmLabel, onConfirm, pending, destructive = true }: {
  open: boolean; onOpenChange: (o: boolean) => void; title: string; description: string; confirmLabel: string;
  onConfirm: () => void | Promise<void>; pending?: boolean; destructive?: boolean;
}) {
  const { t } = useTranslation();
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <div className="flex justify-end gap-2 p-5">
          <Button variant="outline" onClick={() => onOpenChange(false)}>{t("common.cancel")}</Button>
          <Button variant={destructive ? "destructive" : "default"} disabled={pending} autoFocus
            onClick={async () => { await onConfirm(); onOpenChange(false); }}>
            {pending && <Loader2 className="animate-spin" />}{confirmLabel}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
