import { Bell, BellRing, CheckCheck, Cpu, Lightbulb, Mail, MailOpen, MapPin, Search, Target } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { AnimatedNumber, EmptyState, ErrorState, GridSkeleton, OriginBadge, PageHeader, SeverityBadge } from "@/components/shared";
import { RangeFilter } from "@/components/shared/charts";
import { Button } from "@/components/ui/button";
import { Select, Tabs, TabsList, TabsTrigger } from "@/components/ui/overlays";
import { Badge, Card, Input } from "@/components/ui/primitives";
import { useAlertMutations, useAlerts, useLocations } from "@/hooks/queries";
import { formatDateTime, timeAgo } from "@/lib/format";
import { useTranslation } from "@/lib/i18n";
import { cn, titleCase } from "@/lib/utils";
import type { Alert } from "@/types";

const SEVERITIES = ["critical", "high", "moderate", "low", "info"] as const;
const RANK: Record<string, number> = { critical: 0, high: 1, moderate: 2, low: 3, info: 4 };
const TYPES = ["citizen_report", "larvae_detected", "breeding_site", "high_risk_conditions", "critical_reading", "device_disconnected", "abnormal_water", "new_species", "follow_up"];
const STRIPE: Record<string, string> = { critical: "bg-red-600", high: "bg-orange-500", moderate: "bg-amber-400", low: "bg-emerald-500", info: "bg-blue-500" };
const ACTION_TONE: Record<string, string> = {
  critical: "border-red-200 bg-red-50/70 dark:border-red-900 dark:bg-red-950/40",
  high: "border-orange-200 bg-orange-50/70 dark:border-orange-900 dark:bg-orange-950/40",
};

function AlertCard({ a, focused }: { a: Alert; focused: boolean }) {
  const { t, tx, locale } = useTranslation();
  const { mark } = useAlertMutations();
  return (
    <motion.div id={`alert-${a.id}`} layout="position" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
      <Card className={cn("relative overflow-hidden", !a.read && "bg-accent/25", focused && "ring-2 ring-primary")}>
        <span className={cn("absolute inset-y-0 left-0 w-1.5", STRIPE[a.severity])} />
        <div className="flex flex-col gap-3 p-4 pl-6 md:flex-row md:items-start">
          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              {!a.read && <span className="size-2 rounded-full bg-primary" aria-label={t("alerts.unread")} />}
              <p className={cn("font-medium", !a.read && "font-semibold")}>{a.title}</p>
              <SeverityBadge severity={a.severity} />
              <OriginBadge demo={a.demo} />
              <Badge variant="muted">{tx(`alerts.types.${a.type}`, titleCase(a.type))}</Badge>
            </div>
            <p className="text-sm text-muted-foreground">{a.description}</p>
            <div className={cn("flex gap-2 rounded-lg border p-2.5 text-sm", ACTION_TONE[a.severity] ?? "bg-muted/40")}>
              <Lightbulb className="mt-0.5 size-4 shrink-0 text-amber-600" />
              <p><span className="font-medium">{t("alerts.recommended")}:</span> {a.recommended_action}</p>
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
              <span className="flex items-center gap-1"><MapPin className="size-3" />{a.location_name}, {tx(`areas.${a.area}`, a.area)}</span>
              {a.device_id && <Link to={`/devices/${a.device_id}`} className="touch-hit flex items-center gap-1 text-primary hover:underline"><Cpu className="size-3" />{a.device_id}</Link>}
              {a.site_id && <Link to={`/breeding-sites?site=${a.site_id}`} className="touch-hit flex items-center gap-1 text-primary hover:underline"><Target className="size-3" />{a.site_id}</Link>}
              <span title={formatDateTime(a.created_at, locale)}>{timeAgo(a.created_at, locale)}</span>
              <span className="font-mono">{a.id}</span>
            </div>
          </div>
          <Button variant="ghost" size="sm" className="shrink-0 self-start" disabled={mark.isPending} onClick={() => mark.mutate({ id: a.id, read: !a.read })}>
            {a.read ? <><Mail /> {t("alerts.markUnread")}</> : <><MailOpen /> {t("alerts.markRead")}</>}
          </Button>
        </div>
      </Card>
    </motion.div>
  );
}

function Section({ title, description, items, focus }: { title: string; description?: string; items: Alert[]; focus: string | null }) {
  const { num } = useTranslation();
  if (!items.length) return null;
  return (
    <section className="space-y-2.5">
      <div className="flex items-baseline gap-2">
        <h2 className="text-sm font-semibold">{title}</h2>
        <span className="rounded-full bg-muted px-2 text-xs tabular-nums text-muted-foreground">{num(items.length)}</span>
        {description && <span className="hidden text-xs text-muted-foreground sm:inline">{description}</span>}
      </div>
      <AnimatePresence initial={false}>
        {items.map((a) => <AlertCard key={a.id} a={a} focused={focus === a.id} />)}
      </AnimatePresence>
    </section>
  );
}

export default function AlertsPage() {
  const { t, tx, num, isBn } = useTranslation();
  const [params] = useSearchParams();
  const focus = params.get("focus");
  const [tab, setTab] = useState("all");
  const [severity, setSeverity] = useState("all");
  const [type, setType] = useState("all");
  const [area, setArea] = useState("all");
  const [sort, setSort] = useState<"priority" | "newest">("priority");
  const [q, setQ] = useState("");
  const { data: meta } = useLocations();
  const { data, isLoading, error, refetch } = useAlerts({ severity, type, area, q, read: tab === "all" ? undefined : tab === "read", limit: 200 });
  const { markAll } = useAlertMutations();

  useEffect(() => {
    if (focus && data) document.getElementById(`alert-${focus}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [focus, data]);

  // Priority view: unread critical/high first, then other unread, then read; each by severity then recency.
  const groups = useMemo(() => {
    const items = [...(data?.items ?? [])];
    if (sort === "newest") return null;
    items.sort((x, y) => RANK[x.severity] - RANK[y.severity] || +new Date(y.created_at) - +new Date(x.created_at));
    return {
      now: items.filter((a) => !a.read && RANK[a.severity] <= 1),
      review: items.filter((a) => !a.read && RANK[a.severity] > 1),
      read: items.filter((a) => a.read),
    };
  }, [data, sort]);

  return (
    <>
      <PageHeader
        title={t("alerts.title")}
        description={t("alerts.description")}
        actions={<Button variant="outline" onClick={() => markAll.mutate()} disabled={!data?.unread || markAll.isPending}><CheckCheck /> {t("alerts.markAll")}</Button>}
      />

      <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-[repeat(auto-fit,minmax(9.5rem,1fr))]">
        <Card className="flex items-center gap-3 p-3">
          <span className="flex size-9 items-center justify-center rounded-lg bg-red-50 text-red-600 dark:bg-red-950"><BellRing className="size-4" /></span>
          <div><p className="text-xs text-muted-foreground">{t("alerts.unread")}</p><p className="text-lg font-semibold tabular-nums">{data ? <AnimatedNumber value={data.unread} /> : "–"}</p></div>
        </Card>
        {SEVERITIES.map((s) => (
          <button key={s} onClick={() => setSeverity(severity === s ? "all" : s)} aria-pressed={severity === s}
            className={cn("ds-lift flex cursor-pointer items-center gap-3 rounded-xl border bg-card p-3 text-left hover:bg-muted/50", severity === s && "ring-2 ring-primary/40")}>
            <span className={cn("h-9 w-1.5 rounded-full", STRIPE[s])} />
            <div className="min-w-0">
              <p className="truncate text-xs text-muted-foreground">{t("alerts.unreadOf", { level: tx(`risk.${s}`, titleCase(s)) })}</p>
              <p className="text-lg font-semibold tabular-nums">{num(data?.by_severity[s] ?? 0)}</p>
            </div>
          </button>
        ))}
      </div>

      <Card className="mb-5 space-y-3 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Tabs value={tab} onValueChange={setTab}>
            <TabsList>
              <TabsTrigger value="all">{t("alerts.all")}</TabsTrigger>
              <TabsTrigger value="unread">{t("alerts.unread")}</TabsTrigger>
              <TabsTrigger value="read">{t("alerts.read")}</TabsTrigger>
            </TabsList>
          </Tabs>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            {t("alerts.sort")}
            <RangeFilter label={t("alerts.sort")} value={sort} onChange={setSort}
              options={[{ value: "priority", label: t("alerts.byPriority") }, { value: "newest", label: t("alerts.newest") }]} />
          </div>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-4">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 size-4 text-muted-foreground" />
            <Input className="pl-9" placeholder={t("alerts.search")} aria-label={t("alerts.search")} value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <Select ariaLabel={t("alerts.allSeverities")} value={severity} onValueChange={setSeverity}
            options={[{ value: "all", label: t("alerts.allSeverities") }, ...SEVERITIES.map((s) => ({ value: s, label: tx(`risk.${s}`, titleCase(s)) }))]} />
          <Select ariaLabel={t("alerts.allTypes")} value={type} onValueChange={setType}
            options={[{ value: "all", label: t("alerts.allTypes") }, ...TYPES.map((ty) => ({ value: ty, label: tx(`alerts.types.${ty}`, titleCase(ty)) }))]} />
          <Select ariaLabel={t("alerts.allAreas")} value={area} onValueChange={setArea}
            options={[{ value: "all", label: t("alerts.allAreas") }, ...(meta?.areas ?? []).map((a) => ({ value: a, label: tx(`areas.${a}`, a) }))]} />
        </div>
        {isBn && <p className="text-[11px] text-muted-foreground">{t("alerts.sourceNote")}</p>}
      </Card>

      {error ? <ErrorState error={error} onRetry={refetch} /> : isLoading || !data ? <GridSkeleton count={4} className="h-32 sm:col-span-2 xl:col-span-4" /> : data.items.length === 0 ? (
        <EmptyState icon={<Bell className="size-6" />} title={t("alerts.empty")} description={t("alerts.emptyDesc")} />
      ) : (
        <div className="space-y-6">
          {groups ? (
            <>
              <Section title={t("alerts.actNow")} description={t("alerts.actNowDesc")} items={groups.now} focus={focus} />
              <Section title={t("alerts.review")} description={t("alerts.reviewDesc")} items={groups.review} focus={focus} />
              <Section title={t("alerts.earlier")} items={groups.read} focus={focus} />
            </>
          ) : (
            <Section title={t("alerts.results")} items={data.items} focus={focus} />
          )}
          {data.total > data.items.length && <p className="text-center text-xs text-muted-foreground">{t("alerts.showing", { shown: data.items.length, total: data.total })}</p>}
        </div>
      )}
    </>
  );
}
