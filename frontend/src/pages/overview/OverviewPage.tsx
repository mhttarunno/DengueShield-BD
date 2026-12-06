import {
  Activity, AlertTriangle, ArrowRight, Bell, Bug, CheckCircle2, ClipboardList, CloudRain, Cpu, Droplets, FileText, FlaskConical, Gauge, Hourglass,
  ImageUp, MapPin, MapPinned, Megaphone, Microscope, Ruler, ScanSearch, SunMedium, Target, Thermometer, Waves, WifiOff,
} from "lucide-react";
import { motion } from "motion/react";
import { useMemo, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, ComposedChart, Line, Pie, PieChart, ResponsiveContainer, Tooltip as RTooltip, XAxis, YAxis,
} from "recharts";
import { AnimatedNumber, ChartCard, ErrorState, PageHeader, StatCard, TrendIndicator } from "@/components/shared";
import { DataMix } from "@/components/shared/DataMix";
import { ChartBody, Legend, RangeFilter, SERIES, axisProps, gridProps, tooltipProps } from "@/components/shared/charts";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, Skeleton } from "@/components/ui/primitives";
import { useAnalytics, useDashboard, useDevices, useSites } from "@/hooks/queries";
import { timeAgo } from "@/lib/format";
import { useTranslation, type TKey } from "@/lib/i18n";
import { READING_TEXT, RISK_COLORS, RISK_ORDER } from "@/lib/status";
import { cn } from "@/lib/utils";
import type { ActivityItem, AnalyticsOverview } from "@/types";

type Days = 7 | 30 | 90;

const ENV_ICONS: Record<string, ReactNode> = {
  air_temp: <Thermometer />, humidity: <Droplets />, ph: <FlaskConical />, turbidity: <Waves />, water_depth: <Ruler />,
  sunlight_hours: <SunMedium />, rainfall: <CloudRain />, stagnation: <Hourglass />,
};

const ACTIVITY_ICON: Record<string, ReactNode> = {
  larvae: <Bug />, larvae_detected: <Bug />, inspection: <ScanSearch />, device_connected: <Cpu />, device_disconnected: <WifiOff />,
  breeding_site: <Target />, new_species: <Microscope />, abnormal_water: <Droplets />, critical_reading: <Gauge />,
  high_risk_conditions: <AlertTriangle />, follow_up: <Hourglass />, citizen_report: <Megaphone />,
};

const QUICK_ACTIONS = [
  { to: "/report-site", key: "report", icon: <Megaphone /> },
  { to: "/analyzer", key: "analyze", icon: <ImageUp /> },
  { to: "/breeding-sites", key: "register", icon: <Target /> },
  { to: "/monitoring", key: "monitor", icon: <Activity /> },
  { to: "/map", key: "map", icon: <MapPinned /> },
  { to: "/reports", key: "reports", icon: <FileText /> },
] as const;

const SPECIES_COLOR: Record<string, string> = {
  aedes_aegypti: SERIES.red, aedes_albopictus: SERIES.amber, culex: SERIES.blue, anopheles: SERIES.violet, unknown: SERIES.slate,
};

const ENV_METRICS = [
  { key: "air_temp", unit: "°C", color: SERIES.amber },
  { key: "humidity", unit: "%", color: SERIES.blue },
  { key: "rainfall", unit: "mm", color: SERIES.teal },
  { key: "ph", unit: "", color: SERIES.violet },
  { key: "turbidity", unit: "NTU", color: SERIES.slate },
] as const;
type EnvKey = (typeof ENV_METRICS)[number]["key"];

/** Daily points for short periods, weekly sums for 90 days so the line stays readable. */
function bucketTrend(trend: AnalyticsOverview["larvae_trend"], days: Days) {
  if (days < 90) return trend.map((d) => ({ date: d.date, inspections: d.inspections, positive: d.detections }));
  const out: { date: string; inspections: number; positive: number }[] = [];
  for (let i = 0; i < trend.length; i += 7) {
    const chunk = trend.slice(i, i + 7);
    out.push({ date: chunk[0].date, inspections: chunk.reduce((a, d) => a + d.inspections, 0), positive: chunk.reduce((a, d) => a + d.detections, 0) });
  }
  return out;
}

function ActivityFeed({ items }: { items: ActivityItem[] }) {
  const { locale, tx } = useTranslation();
  return (
    <ul className="space-y-0.5">
      {items.map((a, i) => (
        <motion.li key={a.id} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: Math.min(i, 10) * 0.02 }}
          className="flex gap-3 rounded-lg p-2 transition-colors hover:bg-muted/60">
          <span className={cn("mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg [&_svg]:size-4",
            a.severity === "critical" || a.severity === "high" ? "bg-red-50 text-red-600 dark:bg-red-950 dark:text-red-300"
              : a.severity === "moderate" ? "bg-amber-50 text-amber-600 dark:bg-amber-950 dark:text-amber-300" : "bg-accent text-accent-foreground")}>
            {ACTIVITY_ICON[a.kind] ?? <Activity />}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <p className="line-clamp-2 min-w-0 text-sm font-medium" title={a.title}>{a.title}</p>
              <span className="shrink-0 text-[11px] text-muted-foreground">{timeAgo(a.timestamp, locale)}</span>
            </div>
            <p className="line-clamp-1 text-xs text-muted-foreground" title={a.description}>{a.description}</p>
            {a.location_name && <p className="mt-0.5 flex items-center gap-1 text-[11px] text-muted-foreground"><MapPin className="size-3" />{a.location_name}, {tx(`areas.${a.area}`, a.area ?? "")}</p>}
          </div>
        </motion.li>
      ))}
    </ul>
  );
}

/** Single-line, truncated location label for the hotspot bars (Recharts would otherwise wrap it). */
function HotspotTick({ x, y, payload }: { x?: number | string; y?: number | string; payload?: { value: string } }) {
  const v = payload?.value ?? "";
  return (
    <text x={Number(x)} y={Number(y)} dy={4} textAnchor="end" fontSize={11} fill="var(--muted-foreground)">
      <title>{v}</title>
      {v.length > 19 ? v.slice(0, 18) + "…" : v}
    </text>
  );
}

/** A labelled horizontal progress row used for intervention and device summaries. */
function MeterRow({ label, value, max, color, hint }: { label: string; value: number; max: number; color: string; hint?: string }) {
  const { num } = useTranslation();
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0;
  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between gap-2 text-sm">
        <span className="min-w-0">{label}{hint && <span className="ml-1 text-xs text-muted-foreground">· {hint}</span>}</span>
        <span className="font-semibold tabular-nums">{num(value)}</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-muted">
        <motion.div className="h-full rounded-full" style={{ background: color }} initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }} />
      </div>
    </div>
  );
}

export default function OverviewPage() {
  const { t, tx, num, isBn, locale } = useTranslation();
  const [days, setDays] = useState<Days>(30);
  const [envKey, setEnvKey] = useState<EnvKey>("air_temp");
  // On phones the distribution charts and the operations cards are shown one at a time to keep the page short.
  const [distTab, setDistTab] = useState<"risk" | "hotspots" | "species">("risk");
  const [opsTab, setOpsTab] = useState<"intervention" | "devices">("intervention");
  const dash = useDashboard();
  const sites = useSites();
  const devices = useDevices();
  const analytics = useAnalytics({ days });
  const data = dash.data;
  const an = analytics.data;
  const analyticsLoading = analytics.isLoading || (analytics.isFetching && an?.days !== days);

  const day = (iso: string) => new Date(iso).toLocaleDateString(locale, { day: "numeric", month: "short" });
  const stat = (key: string) => data?.stats.find((s) => s.key === key);

  // KPIs derived from the live site registry (no invented history: trends only where the API supplies "previous").
  const k = useMemo(() => {
    const items = sites.data?.items ?? [];
    const open = items.filter((s) => s.status !== "cleaned" && s.status !== "resolved");
    const citizenPending = items.filter((s) => s.source === "citizen_report" && (s.verification_status === "pending" || s.verification_status === "under_review"));
    const pending = new Set([...open.filter((s) => s.status === "follow_up").map((s) => s.id), ...citizenPending.map((s) => s.id)]);
    const citizen = items.filter((s) => s.source === "citizen_report");
    return {
      total: items.length,
      open: open.length,
      larvae: open.filter((s) => s.larvae_detected).length,
      critical: open.filter((s) => s.risk.level === "critical").length,
      pending: pending.size,
      citizenPending: citizenPending.length,
      resolved: items.length - open.length,
      citizen: citizen.length,
      citizenReviewed: citizen.filter((s) => s.verification_status !== "pending").length,
    };
  }, [sites.data]);

  const trend = useMemo(() => (an ? bucketTrend(an.larvae_trend, days) : []), [an, days]);
  const hotspots = useMemo(() => (an?.location_detections ?? []).filter((l) => l.count > 0).slice(0, 8), [an]);
  const species = useMemo(() => (an?.species_distribution ?? []).filter((s) => s.count > 0), [an]);
  const speciesTotal = species.reduce((a, s) => a + s.count, 0);
  const aedesPct = speciesTotal ? Math.round((species.filter((s) => s.dengue_vector).reduce((a, s) => a + s.count, 0) / speciesTotal) * 100) : 0;
  const envMetric = ENV_METRICS.find((m) => m.key === envKey)!;
  const envData = useMemo(() => (an?.environment_trend ?? []).filter((d) => d[envKey] !== null), [an, envKey]);
  const uptime = useMemo(() => {
    const list = an?.device_activity ?? [];
    return { avg: list.length ? Math.round(list.reduce((a, d) => a + d.uptime, 0) / list.length) : 0, lowest: [...list].sort((a, b) => a.uptime - b.uptime).slice(0, 3) };
  }, [an]);
  const dv = devices.data;

  const insights = useMemo(() => {
    const out: { key: string; text: string; to: string; tone: "red" | "amber" | "blue" }[] = [];
    if (k.critical) out.push({ key: "critical", text: t("dash.ins.critical", { n: k.critical }), to: "/breeding-sites?risk=critical", tone: "red" });
    if (k.citizenPending) out.push({ key: "citizen", text: t("dash.ins.citizen", { n: k.citizenPending }), to: "/breeding-sites?source=citizen_report", tone: "amber" });
    const off = dv ? dv.offline + dv.maintenance : 0;
    if (off) out.push({ key: "offline", text: t("dash.ins.offline", { n: off }), to: "/devices", tone: "amber" });
    const water = stat("water_warnings")?.value ?? 0;
    if (water) out.push({ key: "water", text: t("dash.ins.water", { n: water }), to: "/water-quality", tone: "blue" });
    if (hotspots[0]) out.push({ key: "hotspot", text: t("dash.ins.hotspot", { location: hotspots[0].location, n: hotspots[0].count }), to: "/map", tone: "blue" });
    if (speciesTotal) out.push({ key: "aedes", text: t("dash.ins.aedes", { pct: aedesPct }), to: "/detection", tone: "blue" });
    return out.slice(0, 4);
  }, [k, dv, hotspots, speciesTotal, aedesPct, t, data]); // eslint-disable-line react-hooks/exhaustive-deps

  const rangeOptions: { value: Days; label: string }[] = [{ value: 7, label: t("charts.d7") }, { value: 30, label: t("charts.d30") }, { value: 90, label: t("charts.d90") }];
  const kpiLoading = !data || !sites.data || !dv;

  return (
    <>
      <PageHeader
        title={t("overview.title")}
        description={t("overview.description")}
        demo={false}
        meta={data && (
          <span className="inline-flex items-center gap-1.5">
            <span className="relative flex size-2"><span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-60" /><span className="relative inline-flex size-2 rounded-full bg-emerald-500" /></span>
            {t("dash.updated", { ago: timeAgo(data.generated_at, locale) })}
            <DataMix />
          </span>
        )}
        actions={
          <>
            <Button asChild variant="outline"><Link to="/report-site"><Megaphone /> {t("overview.q.report.label")}</Link></Button>
            <Button asChild><Link to="/analyzer"><ImageUp /> {t("overview.analyze")}</Link></Button>
          </>
        }
      />

      {dash.error ? <ErrorState error={dash.error} onRetry={dash.refetch} /> : (
        <div className="space-y-5">
          {/* Primary KPIs */}
          <section aria-label={t("overview.title")} className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
            {kpiLoading ? Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-[132px] rounded-xl" />) : (
              <>
                <StatCard index={0} href="/breeding-sites" label={t("dash.kpi.open.label")} value={k.open} previous={stat("breeding_sites")?.previous ?? null}
                  icon={<Target />} tone="amber" />
                <StatCard index={1} href="/breeding-sites" label={t("dash.kpi.larvae.label")} value={k.larvae} icon={<Bug />} tone="red"
                  footer={t("dash.kpi.larvae.foot", { pct: k.open ? Math.round((k.larvae / k.open) * 100) : 0 })} />
                <StatCard index={2} href="/map" label={t("dash.kpi.highRisk.label")} value={stat("high_risk_locations")?.value ?? 0}
                  previous={stat("high_risk_locations")?.previous ?? null} icon={<AlertTriangle />} tone="red" />
                <StatCard index={3} href="/breeding-sites?source=citizen_report" label={t("dash.kpi.pending.label")} value={k.pending} icon={<ClipboardList />} tone="violet"
                  footer={t("dash.kpi.pending.foot", { citizen: k.citizenPending })} />
                <StatCard index={4} href="/breeding-sites" label={t("dash.kpi.resolved.label")} value={k.resolved} icon={<CheckCircle2 />} tone="green"
                  footer={t("dash.kpi.resolved.foot", { total: k.total })} />
                <StatCard index={5} href="/devices" label={t("dash.kpi.devices.label")} value={dv.online} previous={stat("active_devices")?.previous ?? null} invert
                  icon={<Cpu />} tone="blue" footer={t("dash.kpi.devices.foot", { total: dv.total, offline: dv.offline + dv.maintenance })} />
              </>
            )}
          </section>

          {/* Period filter applies to every chart below it that is built from detection history */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-sm font-semibold text-muted-foreground">{t("charts.period")}</h2>
            <div className="flex flex-wrap items-center gap-2">
              <RangeFilter label={t("charts.period")} value={days} options={rangeOptions} onChange={setDays} />
              <Button variant="ghost" size="sm" asChild><Link to="/analytics">{t("dash.openAnalytics")} <ArrowRight /></Link></Button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
            <ChartCard className="lg:col-span-2" title={t("dash.trendTitle")}
              description={t("dash.trendDesc", { granularity: days < 90 ? t("charts.daily") : t("charts.weekly") })}
              actions={an && <Legend items={[{ label: t("dash.inspections"), color: SERIES.primary }, { label: t("dash.larvaePositive"), color: SERIES.amber }]} />}>
              <ChartBody loading={analyticsLoading && !an} empty={!!an && trend.every((d) => !d.inspections)} height={240}>
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={trend} margin={{ left: -16, right: 8, top: 8 }}>
                    <defs>
                      <linearGradient id="ovInspections" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor={SERIES.primary} stopOpacity={0.2} /><stop offset="1" stopColor={SERIES.primary} stopOpacity={0} /></linearGradient>
                    </defs>
                    <CartesianGrid {...gridProps} />
                    <XAxis dataKey="date" tickFormatter={(d) => day(String(d))} {...axisProps} minTickGap={24} />
                    <YAxis allowDecimals={false} {...axisProps} tickFormatter={(v) => num(Number(v))} />
                    <RTooltip {...tooltipProps} cursor={{ stroke: "var(--border)" }} labelFormatter={(l) => day(String(l))}
                      formatter={(v, name) => [num(Number(v)), name]} />
                    <Area type="monotone" dataKey="inspections" name={t("dash.inspections")} stroke={SERIES.primary} strokeWidth={2} fill="url(#ovInspections)" animationDuration={700} />
                    <Line type="monotone" dataKey="positive" name={t("dash.larvaePositive")} stroke={SERIES.amber} strokeWidth={2.25} dot={false} animationDuration={700} />
                  </ComposedChart>
                </ResponsiveContainer>
              </ChartBody>
              {an && (
                <p className="mt-3 text-xs text-muted-foreground">
                  {t("dash.positivity")}: <b className="text-foreground">{num(an.totals.inspections ? Math.round((an.totals.larvae_detections / an.totals.inspections) * 100) : 0)}%</b>
                  {" · "}{t("dash.inspections")}: <b className="text-foreground">{num(an.totals.inspections)}</b>
                  {" · "}{t("dash.larvaePositive")}: <b className="text-foreground">{num(an.totals.larvae_detections)}</b>
                </p>
              )}
            </ChartCard>

            <Card className="flex flex-col">
              <CardHeader>
                <CardTitle>{t("dash.attention")}</CardTitle>
                <CardDescription>{t("dash.attentionDesc")}</CardDescription>
              </CardHeader>
              <CardContent className="flex-1 space-y-2">
                {kpiLoading ? <Skeleton className="h-40" /> : insights.length === 0 ? (
                  <p className="flex items-center gap-2 text-sm text-muted-foreground"><CheckCircle2 className="size-4 text-emerald-600" />{t("dash.allClear")}</p>
                ) : insights.map((i) => (
                  <Link key={i.key} to={i.to} className="group flex items-start gap-2.5 rounded-lg border px-3 py-2 text-sm pointer-coarse:py-3 transition-colors hover:border-primary/40 hover:bg-muted/40">
                    <span className={cn("mt-1 size-2 shrink-0 rounded-full", i.tone === "red" ? "bg-red-500" : i.tone === "amber" ? "bg-amber-500" : "bg-blue-500")} />
                    <span className="min-w-0 flex-1">{i.text}</span>
                    <ArrowRight className="mt-0.5 size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
                  </Link>
                ))}
              </CardContent>
            </Card>
          </div>

          <RangeFilter className="md:hidden" label={t("dash.show")} value={distTab} onChange={setDistTab}
            options={[{ value: "risk", label: t("dash.tabRisk") }, { value: "hotspots", label: t("dash.tabHotspots") }, { value: "species", label: t("dash.tabSpecies") }]} />
          <div className="!mt-3 grid grid-cols-1 gap-5 md:!mt-5 md:grid-cols-2 xl:grid-cols-3">
            <ChartCard className={cn(distTab !== "risk" && "max-md:hidden")} title={t("overview.riskTitle")} description={t("overview.riskDesc")} info={t("overview.riskInfo")}>
              {!data ? <Skeleton className="h-64" /> : (
                <>
                  <div className="relative h-40">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={RISK_ORDER.map((r) => ({ name: t(`risk.${r}`), value: data.risk_distribution[r] ?? 0 }))}
                          dataKey="value" innerRadius={46} outerRadius={66} paddingAngle={2} stroke="none" animationDuration={700}>
                          {RISK_ORDER.map((r) => <Cell key={r} fill={RISK_COLORS[r]} />)}
                        </Pie>
                        <RTooltip {...tooltipProps} formatter={(v, n) => [num(Number(v)), n]} />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                      <p className="text-fluid-stat font-semibold tabular-nums">{num(Object.values(data.risk_distribution).reduce((a, b) => a + b, 0))}</p>
                      <p className="text-xs text-muted-foreground">{t("common.sites")}</p>
                    </div>
                  </div>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    {RISK_ORDER.map((r) => (
                      <Link key={r} to={`/breeding-sites?risk=${r}`} className="flex items-center justify-between rounded-md border px-2.5 py-1.5 text-sm transition-colors hover:bg-muted pointer-coarse:min-h-11">
                        <span className="flex items-center gap-2"><span className="size-2.5 rounded-full" style={{ background: RISK_COLORS[r] }} />{t(`risk.${r}`)}</span>
                        <span className="font-semibold tabular-nums">{num(data.risk_distribution[r] ?? 0)}</span>
                      </Link>
                    ))}
                  </div>
                  <p className="mt-2 text-[11px] text-muted-foreground">{t("overview.riskNotice")}</p>
                </>
              )}
            </ChartCard>

            <ChartCard className={cn(distTab !== "hotspots" && "max-md:hidden")} title={t("dash.hotspotsTitle")} description={t("dash.hotspotsDesc")}>
              <ChartBody loading={analyticsLoading && !an} empty={!!an && hotspots.length === 0} height={250}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={hotspots} layout="vertical" margin={{ left: 0, right: 16 }}>
                    <CartesianGrid {...gridProps} vertical horizontal={false} />
                    <XAxis type="number" allowDecimals={false} {...axisProps} tickFormatter={(v) => num(Number(v))} />
                    <YAxis type="category" dataKey="location" width={128} {...axisProps} interval={0} tick={HotspotTick} />
                    <RTooltip {...tooltipProps} formatter={(v) => [num(Number(v)), t("dash.detections")]} />
                    <Bar dataKey="count" radius={[0, 4, 4, 0]} barSize={14} animationDuration={700}>
                      {hotspots.map((h, i) => <Cell key={h.location} fill={i < 3 ? SERIES.red : SERIES.amber} fillOpacity={i < 3 ? 0.9 : 0.7} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </ChartBody>
            </ChartCard>

            <ChartCard title={t("dash.speciesTitle")} description={t("dash.speciesDesc")} className={cn("md:col-span-2 xl:col-span-1", distTab !== "species" && "max-md:hidden")}>
              <ChartBody loading={analyticsLoading && !an} empty={!!an && speciesTotal === 0} height={250}>
                <div className="flex h-full flex-col gap-3 sm:flex-row sm:items-center xl:flex-col xl:items-stretch xl:gap-0">
                  <div className="relative h-36 shrink-0 sm:w-1/2 xl:w-auto">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={species} dataKey="count" nameKey="name" innerRadius={42} outerRadius={62} paddingAngle={2} stroke="none" animationDuration={700}>
                          {species.map((s) => <Cell key={s.key} fill={SPECIES_COLOR[s.key] ?? SERIES.slate} />)}
                        </Pie>
                        <RTooltip {...tooltipProps} formatter={(v, n) => [`${num(Number(v))} (${num(Math.round((Number(v) / speciesTotal) * 100))}%)`, n]} />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                      <p className="text-xl font-semibold">{num(speciesTotal)}</p>
                      <p className="text-[11px] text-muted-foreground">{t("dash.identified")}</p>
                    </div>
                  </div>
                  <ul className="space-y-1 text-sm sm:flex-1 xl:mt-2">
                    {species.map((s) => (
                      <li key={s.key} className="flex items-center justify-between gap-2">
                        <span className="flex min-w-0 items-center gap-2">
                          <span className="size-2.5 shrink-0 rounded-full" style={{ background: SPECIES_COLOR[s.key] ?? SERIES.slate }} />
                          <span className="truncate italic">{s.name}</span>
                          {s.dengue_vector && <span className="shrink-0 rounded-full bg-red-50 px-1.5 text-[10px] font-medium text-red-700 dark:bg-red-950 dark:text-red-300">{t("dash.vector")}</span>}
                        </span>
                        <span className="tabular-nums text-muted-foreground">{num(s.count)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </ChartBody>
            </ChartCard>
          </div>

          <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
            <ChartCard className="xl:col-span-2" title={t("dash.envTitle")} description={t("dash.envDesc")}
              actions={
                <div className="-mx-1 w-[calc(100%+0.5rem)] overflow-x-auto px-1 scroll-thin sm:mx-0 sm:w-auto sm:max-w-full sm:px-0">
                  <RangeFilter label={t("dash.envTitle")} value={envKey} onChange={setEnvKey}
                    options={ENV_METRICS.map((m) => ({ value: m.key, label: tx(`sensors.${m.key}`, m.key) }))} />
                </div>
              }>
              <ChartBody loading={analyticsLoading && !an} empty={!!an && envData.length === 0} height={190} fill>
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={envData} margin={{ left: -12, right: 8, top: 8 }}>
                    <defs>
                      <linearGradient id="ovEnv" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor={envMetric.color} stopOpacity={0.3} /><stop offset="1" stopColor={envMetric.color} stopOpacity={0} /></linearGradient>
                    </defs>
                    <CartesianGrid {...gridProps} />
                    <XAxis dataKey="date" tickFormatter={(d) => day(String(d))} {...axisProps} minTickGap={24} />
                    <YAxis {...axisProps} domain={["auto", "auto"]} tickFormatter={(v) => num(Number(v))} />
                    <RTooltip {...tooltipProps} cursor={{ stroke: "var(--border)" }} labelFormatter={(l) => day(String(l))}
                      formatter={(v) => [`${num(Number(v))} ${envMetric.unit}`.trim(), tx(`sensors.${envKey}`, envKey)]} />
                    <Area key={envKey} type="monotone" dataKey={envKey} stroke={envMetric.color} strokeWidth={2} fill="url(#ovEnv)" animationDuration={600} />
                  </AreaChart>
                </ResponsiveContainer>
              </ChartBody>
              {data && (
                <ul className="mt-4 grid shrink-0 grid-cols-2 gap-2 sm:grid-cols-4">
                  {data.environment.map((m) => (
                    <li key={m.key} data-env-tile title={isBn ? undefined : m.explanation}
                      className="flex min-w-0 flex-col gap-1 rounded-lg border bg-background/60 p-2.5">
                      <span className="flex min-w-0 items-start gap-1.5 text-xs leading-snug text-muted-foreground [&_svg]:mt-0.5 [&_svg]:size-3.5 [&_svg]:shrink-0">
                        {ENV_ICONS[m.key]}<span className="min-w-0 [overflow-wrap:anywhere]">{tx(`sensors.${m.key}`, m.label)}</span>
                      </span>
                      <span className="flex min-w-0 flex-wrap items-baseline gap-x-1 tabular-nums">
                        <span className="text-lg font-semibold leading-tight">{typeof m.value === "number" ? num(m.value) : m.value}</span>
                        {m.unit !== "pH" && <span className="text-xs text-muted-foreground">{m.unit}</span>}
                      </span>
                      <span className={cn("mt-auto inline-flex items-center gap-1 text-[11px] font-medium", READING_TEXT[m.status])}>
                        <span className="size-1.5 shrink-0 rounded-full bg-current" />{tx(`readingStatus.${m.status}`, m.status)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </ChartCard>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 md:gap-5 xl:grid-cols-1">
              <RangeFilter className="md:hidden" label={t("dash.show")} value={opsTab} onChange={setOpsTab}
                options={[{ value: "intervention", label: t("dash.tabIntervention") }, { value: "devices", label: t("dash.tabDevices") }]} />
              <Card className={cn(opsTab !== "intervention" && "max-md:hidden")}>
                <CardHeader>
                  <CardTitle>{t("dash.interventionTitle")}</CardTitle>
                  <CardDescription>{t("dash.interventionDesc")}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  {!sites.data || !an ? <Skeleton className="h-40" /> : (
                    <>
                      <MeterRow label={t("dash.iv.reports")} hint={t("dash.allTime")} value={k.citizen} max={Math.max(k.citizen, 1)} color={SERIES.violet} />
                      <MeterRow label={t("dash.iv.reviewed")} value={k.citizenReviewed} max={Math.max(k.citizen, 1)} color={SERIES.blue} />
                      <MeterRow label={t("dash.iv.inspections", { days })} value={an.totals.inspections} max={Math.max(an.totals.inspections, 1)} color={SERIES.teal} />
                      <MeterRow label={t("dash.iv.eliminated")} hint={t("dash.allTime")} value={k.resolved} max={Math.max(k.total, 1)} color={SERIES.primary} />
                    </>
                  )}
                </CardContent>
              </Card>

              <Card className={cn(opsTab !== "devices" && "max-md:hidden")}>
                <CardHeader className="flex-row items-start justify-between gap-2">
                  <div>
                    <CardTitle>{t("dash.devicesTitle")}</CardTitle>
                    <CardDescription>{t("dash.devicesDesc")}</CardDescription>
                  </div>
                  <Button variant="ghost" size="sm" asChild><Link to="/devices">{t("dash.manage")}</Link></Button>
                </CardHeader>
                <CardContent className="space-y-3">
                  {!dv ? <Skeleton className="h-28" /> : (
                    <>
                      <div className="flex h-2.5 overflow-hidden rounded-full bg-muted" role="img"
                        aria-label={`${t("dash.online")} ${dv.online}, ${t("dash.offline")} ${dv.offline}, ${t("dash.maintenance")} ${dv.maintenance}`}>
                        {([["online", dv.online, "bg-emerald-500"], ["maintenance", dv.maintenance, "bg-amber-400"], ["offline", dv.offline, "bg-slate-400"]] as const).map(([key, n, cls]) => (
                          <motion.div key={key} className={cls} initial={{ width: 0 }} animate={{ width: `${(n / Math.max(dv.total, 1)) * 100}%` }} transition={{ duration: 0.7 }} />
                        ))}
                      </div>
                      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
                        <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-emerald-500" />{t("dash.online")} <b>{num(dv.online)}</b></span>
                        <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-amber-400" />{t("dash.maintenance")} <b>{num(dv.maintenance)}</b></span>
                        <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-slate-400" />{t("dash.offline")} <b>{num(dv.offline)}</b></span>
                      </div>
                      {an && an.device_activity.length > 0 && (
                        <div className="rounded-lg bg-muted/50 p-2.5 text-xs">
                          <p className="flex justify-between"><span className="text-muted-foreground">{t("dash.avgUptime")}</span><b>{num(uptime.avg)}%</b></p>
                          <p className="mt-1.5 text-muted-foreground">{t("dash.lowestUptime")}</p>
                          {uptime.lowest.map((d) => (
                            <Link key={d.device_id} to={`/devices/${d.device_id}`} className="mt-1 flex justify-between gap-2 hover:text-primary pointer-coarse:min-h-11 pointer-coarse:items-center">
                              <span className="truncate">{d.name}</span><span className="tabular-nums">{num(Math.round(d.uptime))}%</span>
                            </Link>
                          ))}
                        </div>
                      )}
                    </>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Secondary 30-day and live figures from the dashboard summary, as one compact strip */}
          <Card aria-labelledby="secondary-stats" className="p-0">
            <h2 id="secondary-stats" className="px-4 pt-3 text-xs font-semibold text-muted-foreground">{t("dash.secondary")}</h2>
            {!data ? <Skeleton className="m-4 h-12" /> : (
              <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6">
                {(
                  [
                    ["larvae", <Bug />, "/detection"], ["species", <Microscope />, "/detection"], ["water_warnings", <Droplets />, "/water-quality"],
                    ["active_alerts", <Bell />, "/alerts"], ["offline_devices", <WifiOff />, "/devices"], ["locations", <MapPin />, "/map"],
                  ] as const
                ).map(([key, icon, href]) => {
                  const st = stat(key);
                  if (!st) return null;
                  return (
                    <Link key={key} to={href} className="group flex items-center gap-2.5 px-4 py-2.5 transition-colors hover:bg-muted/50">
                      <span className="text-muted-foreground group-hover:text-primary [&_svg]:size-4">{icon}</span>
                      <span className="min-w-0">
                        <span className="block truncate text-[11px] text-muted-foreground">{tx(`overview.stats.${key}.label`, st.label)}</span>
                        <span className="flex items-baseline gap-1.5">
                          <b className="text-base tabular-nums"><AnimatedNumber value={st.value} /></b>
                          {st.previous !== null && st.previous !== undefined && <TrendIndicator value={st.value} previous={st.previous} invert={key === "locations"} />}
                        </span>
                      </span>
                    </Link>
                  );
                })}
              </div>
            )}
          </Card>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardHeader className="flex-row items-center justify-between">
                <CardTitle>{t("overview.recent")}</CardTitle>
                <Button variant="ghost" size="sm" asChild><Link to="/alerts">{t("overview.viewAlerts")}</Link></Button>
              </CardHeader>
              <CardContent className="max-h-[17rem] overflow-y-auto scroll-thin">
                {isBn && <p className="mb-2 text-[11px] text-muted-foreground">{t("overview.activityNote")}</p>}
                {!data ? <Skeleton className="h-64" /> : <ActivityFeed items={data.activities} />}
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle>{t("overview.quick")}</CardTitle></CardHeader>
              <CardContent className="grid grid-cols-[repeat(auto-fill,minmax(9rem,1fr))] gap-2">
                {QUICK_ACTIONS.map((q) => (
                  <Link key={q.key} to={q.to} title={t(`overview.q.${q.key}.desc` as TKey)}
                    className="group flex items-center gap-2 rounded-lg border p-2.5 text-sm font-medium transition-colors hover:border-primary/40 hover:bg-accent/50">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-accent text-primary [&_svg]:size-4">{q.icon}</span>
                    <span className="min-w-0 leading-tight [overflow-wrap:anywhere] group-hover:text-primary">{t(`overview.q.${q.key}.label` as TKey)}</span>
                  </Link>
                ))}
              </CardContent>
            </Card>
          </div>

        </div>
      )}
    </>
  );
}
