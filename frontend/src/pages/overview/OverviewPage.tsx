import {
  Activity, AlertTriangle, Bell, Bug, CloudRain, Cpu, Droplets, FileText, FlaskConical, Gauge, Hourglass, ImageUp, MapPin,
  MapPinned, Microscope, Ruler, ScanSearch, SunMedium, Target, Thermometer, Waves, WifiOff,
} from "lucide-react";
import { motion } from "motion/react";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { Area, AreaChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip as RTooltip, XAxis, YAxis } from "recharts";
import { ChartCard, ErrorState, GridSkeleton, InfoTip, Notice, PageHeader, SeverityBadge, StatCard } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/primitives";
import { useDashboard } from "@/hooks/queries";
import { shortDate, timeAgo } from "@/lib/format";
import { READING_TEXT, RISK_COLORS, RISK_LABEL, RISK_ORDER } from "@/lib/status";
import { cn } from "@/lib/utils";
import type { ActivityItem } from "@/types";

const STAT_META: Record<string, { icon: ReactNode; tone: "green" | "amber" | "red" | "blue" | "slate"; invert?: boolean }> = {
  total_devices: { icon: <Cpu />, tone: "green", invert: true },
  active_devices: { icon: <Activity />, tone: "green", invert: true },
  offline_devices: { icon: <WifiOff />, tone: "red" },
  locations: { icon: <MapPin />, tone: "blue" },
  larvae: { icon: <Bug />, tone: "amber" },
  species: { icon: <Microscope />, tone: "blue" },
  breeding_sites: { icon: <Target />, tone: "amber" },
  high_risk_locations: { icon: <AlertTriangle />, tone: "red" },
  water_warnings: { icon: <Droplets />, tone: "amber" },
  active_alerts: { icon: <Bell />, tone: "red" },
};

const ENV_ICONS: Record<string, ReactNode> = {
  air_temp: <Thermometer />, humidity: <Droplets />, ph: <FlaskConical />, turbidity: <Waves />, water_depth: <Ruler />,
  sunlight_hours: <SunMedium />, rainfall: <CloudRain />, stagnation: <Hourglass />,
};

const ACTIVITY_ICON: Record<string, ReactNode> = {
  larvae: <Bug />, larvae_detected: <Bug />, inspection: <ScanSearch />, device_connected: <Cpu />, device_disconnected: <WifiOff />,
  breeding_site: <Target />, new_species: <Microscope />, abnormal_water: <Droplets />, critical_reading: <Gauge />,
  high_risk_conditions: <AlertTriangle />, follow_up: <Hourglass />,
};

const QUICK_ACTIONS = [
  { to: "/analyzer", label: "Analyze an Image", desc: "Upload a photo for AI analysis", icon: <ImageUp /> },
  { to: "/breeding-sites", label: "Register a Site", desc: "Log or manage breeding sites", icon: <Target /> },
  { to: "/monitoring", label: "Live Monitoring", desc: "Watch sensor readings update", icon: <Activity /> },
  { to: "/map", label: "Explore Risk Map", desc: "Bangladesh surveillance map", icon: <MapPinned /> },
  { to: "/reports", label: "Generate Report", desc: "Export CSV or PDF", icon: <FileText /> },
];

function ActivityFeed({ items }: { items: ActivityItem[] }) {
  return (
    <ul className="space-y-1">
      {items.map((a, i) => (
        <motion.li key={a.id} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.02 }}
          className="flex gap-3 rounded-lg p-2 hover:bg-muted/60">
          <span className={cn("mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg [&_svg]:size-4",
            a.severity === "critical" || a.severity === "high" ? "bg-red-50 text-red-600 dark:bg-red-950 dark:text-red-300"
              : a.severity === "moderate" ? "bg-amber-50 text-amber-600 dark:bg-amber-950 dark:text-amber-300" : "bg-accent text-accent-foreground")}>
            {ACTIVITY_ICON[a.kind] ?? <Activity />}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <p className="truncate text-sm font-medium">{a.title}</p>
              <span className="shrink-0 text-[11px] text-muted-foreground">{timeAgo(a.timestamp)}</span>
            </div>
            <p className="line-clamp-1 text-xs text-muted-foreground">{a.description}</p>
            {a.location_name && <p className="mt-0.5 flex items-center gap-1 text-[11px] text-muted-foreground"><MapPin className="size-3" />{a.location_name}, {a.area}</p>}
          </div>
        </motion.li>
      ))}
    </ul>
  );
}

export default function OverviewPage() {
  const { data, isLoading, error, refetch } = useDashboard();

  return (
    <>
      <PageHeader
        title="Overview Dashboard"
        description="A summary of mosquito breeding surveillance across the simulated DengueShield network in Bangladesh."
        actions={<Button asChild><Link to="/analyzer"><ImageUp /> Analyze an image</Link></Button>}
      />
      {error ? <ErrorState error={error} onRetry={refetch} /> : isLoading || !data ? <GridSkeleton count={10} /> : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            {data.stats.map((s, i) => (
              <StatCard key={s.key} index={i} label={s.label} value={s.value} previous={s.previous} explanation={s.explanation}
                icon={STAT_META[s.key]?.icon} tone={STAT_META[s.key]?.tone} invert={STAT_META[s.key]?.invert} />
            ))}
          </div>

          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-1.5">Environmental Overview <InfoTip text="Averages across all online devices, refreshed live from simulated sensors." /></CardTitle>
                <p className="text-sm text-muted-foreground">Live network averages</p>
              </div>
              <span className="flex items-center gap-1.5 text-xs text-muted-foreground"><span className="size-2 animate-pulse rounded-full bg-emerald-500" /> Live</span>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-3 md:grid-cols-4 2xl:grid-cols-8">
              {data.environment.map((m) => (
                <div key={m.key} className="rounded-lg border bg-background/60 p-3">
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground [&_svg]:size-3.5">
                    {ENV_ICONS[m.key]} <span className="truncate">{m.label}</span>
                    <InfoTip text={m.explanation} className="ml-auto" />
                  </div>
                  <p className="mt-1.5 text-xl font-semibold tabular-nums">{m.value}<span className="ml-1 text-xs font-normal text-muted-foreground">{m.unit !== "pH" && m.unit}</span></p>
                  <p className={cn("text-[11px] font-medium capitalize", READING_TEXT[m.status])}>{m.status}</p>
                </div>
              ))}
            </CardContent>
          </Card>

          <div className="grid gap-6 xl:grid-cols-3">
            <ChartCard title="Risk Overview" description="Breeding sites by placeholder risk level" info="Risk scores are simulated placeholders until a validated risk-assessment model is integrated.">
              <div className="relative h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={RISK_ORDER.map((k) => ({ name: RISK_LABEL[k], value: data.risk_distribution[k] ?? 0, key: k }))}
                      dataKey="value" innerRadius={58} outerRadius={85} paddingAngle={3} stroke="none">
                      {RISK_ORDER.map((k) => <Cell key={k} fill={RISK_COLORS[k]} />)}
                    </Pie>
                    <RTooltip />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <p className="text-2xl font-semibold">{Object.values(data.risk_distribution).reduce((a, b) => a + b, 0)}</p>
                  <p className="text-xs text-muted-foreground">sites</p>
                </div>
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {RISK_ORDER.map((k) => (
                  <Link key={k} to={`/breeding-sites?risk=${k}`} className="flex items-center justify-between rounded-md border px-2.5 py-1.5 text-sm hover:bg-muted">
                    <span className="flex items-center gap-2"><span className="size-2.5 rounded-full" style={{ background: RISK_COLORS[k] }} />{RISK_LABEL[k]}</span>
                    <span className="font-semibold tabular-nums">{data.risk_distribution[k] ?? 0}</span>
                  </Link>
                ))}
              </div>
              <Notice tone="amber"><span className="text-xs">Simulated placeholder scores - not an epidemiologically validated dengue prediction.</span></Notice>
            </ChartCard>

            <ChartCard title="Detections (last 14 days)" description="Larvae-positive checks vs total checks" className="xl:col-span-2">
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data.detections_trend} margin={{ left: -20, right: 8 }}>
                    <defs>
                      <linearGradient id="gLarvae" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#f59e0b" stopOpacity={0.35} /><stop offset="1" stopColor="#f59e0b" stopOpacity={0} /></linearGradient>
                      <linearGradient id="gChecks" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#146c43" stopOpacity={0.25} /><stop offset="1" stopColor="#146c43" stopOpacity={0} /></linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                    <XAxis dataKey="date" tickFormatter={shortDate} fontSize={11} stroke="var(--muted-foreground)" />
                    <YAxis allowDecimals={false} fontSize={11} stroke="var(--muted-foreground)" />
                    <RTooltip labelFormatter={(l) => shortDate(String(l))} contentStyle={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 8 }} />
                    <Area type="monotone" dataKey="checks" name="Checks" stroke="#146c43" fill="url(#gChecks)" strokeWidth={2} />
                    <Area type="monotone" dataKey="larvae" name="Larvae-positive" stroke="#f59e0b" fill="url(#gLarvae)" strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>
          </div>

          <div className="grid gap-6 xl:grid-cols-3">
            <Card className="xl:col-span-2">
              <CardHeader className="flex-row items-center justify-between">
                <CardTitle>Recent Activities</CardTitle>
                <Button variant="ghost" size="sm" asChild><Link to="/alerts">View alerts</Link></Button>
              </CardHeader>
              <CardContent className="max-h-[28rem] overflow-y-auto scroll-thin">
                <ActivityFeed items={data.activities} />
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle>Quick Actions</CardTitle></CardHeader>
              <CardContent className="grid gap-2">
                {QUICK_ACTIONS.map((q) => (
                  <Link key={q.to + q.label} to={q.to} className="group flex items-center gap-3 rounded-lg border p-3 transition-colors hover:border-primary/40 hover:bg-accent/50">
                    <span className="flex size-10 items-center justify-center rounded-lg bg-primary text-white [&_svg]:size-5">{q.icon}</span>
                    <span className="min-w-0">
                      <span className="block text-sm font-medium group-hover:text-primary">{q.label}</span>
                      <span className="block text-xs text-muted-foreground">{q.desc}</span>
                    </span>
                  </Link>
                ))}
                <div className="mt-2 rounded-lg bg-muted/60 p-3 text-xs text-muted-foreground">
                  Latest critical alert: {data.activities.find((a) => a.severity === "critical")
                    ? <><SeverityBadge severity="critical" /> {data.activities.find((a) => a.severity === "critical")!.title}</>
                    : "none in the current feed."}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </>
  );
}
