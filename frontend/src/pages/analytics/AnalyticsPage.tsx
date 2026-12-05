import { Bug, ScanSearch, ShieldAlert, Sigma } from "lucide-react";
import { useState } from "react";
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { tooltipStyle } from "@/components/shared/HistoryChart";
import { ChartCard, EmptyState, ErrorState, GridSkeleton, Notice, PageHeader, StatCard } from "@/components/shared";
import { Select } from "@/components/ui/overlays";
import { useAnalytics, useLocations } from "@/hooks/queries";
import { shortDate } from "@/lib/format";
import { useTranslation, type TKey } from "@/lib/i18n";
import { CHART, RISK_COLORS, RISK_LABEL } from "@/lib/status";
import { RiskCalculator } from "./RiskCalculator";

const SPECIES_COLORS: Record<string, string> = { aedes_aegypti: "#dc2626", aedes_albopictus: "#f97316", culex: "#2563eb", anopheles: "#8b5cf6", unknown: "#94a3b8" };
const RANGES: { value: string; key: TKey }[] = [{ value: "7", key: "ranges.d7" }, { value: "30", key: "ranges.d30" }, { value: "90", key: "ranges.d90" }, { value: "180", key: "ranges.d180" }];
const axis = { fontSize: 11, stroke: "var(--muted-foreground)" };
const grid = <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />;

export default function AnalyticsPage() {
  const { t, tx } = useTranslation();
  const ranges = RANGES.map((r) => ({ value: r.value, label: t(r.key) }));
  const [days, setDays] = useState("30");
  const [area, setArea] = useState("all");
  const { data: meta } = useLocations();
  const { data, isLoading, error, refetch, isFetching } = useAnalytics({ days: Number(days), area });

  return (
    <>
      <PageHeader
        title={t("analytics.title")}
        description={t("analytics.desc")}
        actions={
          <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto">
            <Select className="sm:w-40" ariaLabel={t("ui.dateRange")} value={days} onValueChange={setDays} options={ranges} />
            <Select className="sm:w-40" ariaLabel={t("ui.area")} value={area} onValueChange={setArea} options={[{ value: "all", label: t("ui.allAreas") }, ...(meta?.areas ?? []).map((a) => ({ value: a, label: a }))]} />
          </div>
        }
      />
      {error ? <ErrorState error={error} onRetry={refetch} /> : isLoading || !data ? <GridSkeleton count={8} className="h-64" /> : (
        <div className={isFetching ? "space-y-6 opacity-70 transition-opacity" : "space-y-6 transition-opacity"}>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label={t("analytics.inspections")} value={data.totals.inspections} icon={<ScanSearch />} explanation={t("analytics.inspectionsExp", { range: ranges.find((r) => r.value === days)?.label ?? "" })} />
            <StatCard label={t("analytics.positive")} value={data.totals.larvae_detections} icon={<Bug />} tone="amber" explanation={t("analytics.positiveExp", { pct: data.totals.inspections ? Math.round((data.totals.larvae_detections / data.totals.inspections) * 100) : 0 })} />
            <StatCard label={t("analytics.counted")} value={data.totals.larvae_counted} icon={<Sigma />} tone="blue" explanation={t("analytics.countedExp")} />
            <StatCard label={t("analytics.aedes")} value={data.totals.aedes_detections} icon={<ShieldAlert />} tone="red" explanation={t("analytics.aedesExp")} />
          </div>

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
            <ChartCard title={t("analytics.trend")} description={t("analytics.trendDesc")} className="xl:col-span-2">
              <div className="h-72">
                <ResponsiveContainer>
                  <AreaChart data={data.larvae_trend} margin={{ left: -20, right: 8 }}>
                    {grid}
                    <XAxis dataKey="date" tickFormatter={shortDate} {...axis} minTickGap={20} />
                    <YAxis allowDecimals={false} {...axis} />
                    <Tooltip contentStyle={tooltipStyle} labelFormatter={(l) => shortDate(String(l))} />
                    <Legend />
                    <Area type="monotone" dataKey="inspections" name={t("analytics.sInspections")} stroke="#146c43" fill="#146c43" fillOpacity={0.12} strokeWidth={2} />
                    <Area type="monotone" dataKey="detections" name={t("analytics.sPositive")} stroke="#f59e0b" fill="#f59e0b" fillOpacity={0.25} strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>
            <ChartCard title={t("analytics.speciesDist")} info={t("analytics.speciesInfo")}>
              {data.species_distribution.length === 0 ? <EmptyState title={t("analytics.noSpecies")} /> : (
                <div className="h-72">
                  <ResponsiveContainer>
                    <PieChart>
                      <Pie data={data.species_distribution.map((s) => ({ ...s, fill: SPECIES_COLORS[s.key] ?? CHART[8] }))} dataKey="count" nameKey="name" innerRadius={50} outerRadius={85} paddingAngle={2} />
                      <Tooltip contentStyle={tooltipStyle} />
                      <Legend wrapperStyle={{ fontSize: 12 }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              )}
            </ChartCard>
          </div>

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            <ChartCard title={t("analytics.tempHum")} description={t("analytics.tempHumDesc")}>
              <div className="h-64">
                <ResponsiveContainer>
                  <LineChart data={data.environment_trend} margin={{ left: -15, right: 8 }}>
                    {grid}
                    <XAxis dataKey="date" tickFormatter={shortDate} {...axis} minTickGap={20} />
                    <YAxis yAxisId="t" {...axis} unit="°" domain={[(m: number) => Math.floor(m - 2), (m: number) => Math.ceil(m + 2)]} />
                    <YAxis yAxisId="h" orientation="right" {...axis} unit="%" domain={[(m: number) => Math.floor(m - 5), (m: number) => Math.min(100, Math.ceil(m + 5))]} />
                    <Tooltip contentStyle={tooltipStyle} labelFormatter={(l) => shortDate(String(l))} />
                    <Legend />
                    <Line yAxisId="t" dataKey="air_temp" name={t("analytics.sTemp")} stroke="#f97316" dot={false} strokeWidth={2} />
                    <Line yAxisId="h" dataKey="humidity" name={t("analytics.sHum")} stroke="#2563eb" dot={false} strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>
            <ChartCard title={t("analytics.water")} description={t("analytics.waterDesc")}>
              <div className="h-64">
                <ResponsiveContainer>
                  <LineChart data={data.environment_trend} margin={{ left: -15, right: 8 }}>
                    {grid}
                    <XAxis dataKey="date" tickFormatter={shortDate} {...axis} minTickGap={20} />
                    <YAxis yAxisId="p" {...axis} domain={[5, 9]} />
                    <YAxis yAxisId="n" orientation="right" {...axis} domain={[0, (m: number) => Math.ceil(m + 3)]} />
                    <Tooltip contentStyle={tooltipStyle} labelFormatter={(l) => shortDate(String(l))} />
                    <Legend />
                    <Line yAxisId="p" dataKey="ph" name="pH" stroke="#146c43" dot={false} strokeWidth={2} />
                    <Line yAxisId="n" dataKey="turbidity" name={t("analytics.sTurb")} stroke="#a16207" dot={false} strokeWidth={2} />
                    <Line yAxisId="n" dataKey="rainfall" name={t("analytics.sRain")} stroke="#0ea5e9" dot={false} strokeWidth={1.5} strokeDasharray="4 3" />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>
          </div>

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
            <ChartCard title={t("analytics.sourceDist")} description={t("analytics.sourceDistDesc")}>
              <div className="h-72">
                <ResponsiveContainer>
                  <BarChart data={data.source_distribution.map((d) => ({ ...d, name: tx(`categories.${d.name.toLowerCase().replace(/ /g, "_")}`, d.name) }))} layout="vertical" margin={{ left: 30 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" horizontal={false} />
                    <XAxis type="number" allowDecimals={false} {...axis} />
                    <YAxis type="category" dataKey="name" width={110} {...axis} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Bar dataKey="count" name={t("analytics.sPositiveChecks")} fill="#10b981" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>
            <ChartCard title={t("analytics.riskDist")} description={t("analytics.riskDistDesc")}>
              <div className="h-72">
                <ResponsiveContainer>
                  <BarChart data={data.risk_distribution.map((r) => ({ ...r, label: tx(`risk.${r.level}`, RISK_LABEL[r.level]) }))} margin={{ left: -20 }}>
                    {grid}
                    <XAxis dataKey="label" {...axis} />
                    <YAxis allowDecimals={false} {...axis} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Bar dataKey="count" name={t("analytics.sSites")} radius={[4, 4, 0, 0]}>
                      {data.risk_distribution.map((r) => <Cell key={r.level} fill={RISK_COLORS[r.level]} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>
            <ChartCard title={t("analytics.locations")} description={t("analytics.locationsDesc")}>
              <div className="h-72">
                <ResponsiveContainer>
                  <BarChart data={data.location_detections} layout="vertical" margin={{ left: 40 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" horizontal={false} />
                    <XAxis type="number" allowDecimals={false} {...axis} />
                    <YAxis type="category" dataKey="location" width={130} {...axis} tick={{ fontSize: 10 }} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Bar dataKey="count" name={t("analytics.sDetections")} fill="#f59e0b" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>
          </div>

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            <ChartCard title={t("analytics.monthly")} description={t("analytics.monthlyDesc")}>
              <div className="h-72">
                <ResponsiveContainer>
                  <BarChart data={data.monthly} margin={{ left: -20 }}>
                    {grid}
                    <XAxis dataKey="month" {...axis} />
                    <YAxis allowDecimals={false} {...axis} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Legend />
                    <Bar dataKey="inspections" name={t("analytics.sInspections")} fill="#146c43" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="larvae" name={t("analytics.sPositive")} fill="#f59e0b" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="aedes" name="Aedes" fill="#dc2626" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>
            <ChartCard title={t("analytics.activity")} description={t("analytics.activityDesc")}>
              <div className="h-72">
                <ResponsiveContainer>
                  <BarChart data={data.device_activity} margin={{ left: -20, bottom: 30 }}>
                    {grid}
                    <XAxis dataKey="device_id" {...axis} angle={-35} textAnchor="end" interval={0} tick={{ fontSize: 9 }} />
                    <YAxis {...axis} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Legend verticalAlign="top" />
                    <Bar dataKey="uptime" name={t("analytics.sUptime")} fill="#2563eb" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="detections" name={t("analytics.sDetections")} fill="#10b981" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>
          </div>

          <ChartCard title={t("analytics.compare")} description={t("analytics.compareDesc")}>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-sm">
                <thead className="text-left text-xs text-muted-foreground">
                  <tr className="border-b"><th className="py-2">{t("analytics.cArea")}</th><th>{t("analytics.cTemp")}</th><th>{t("analytics.cHum")}</th><th>{t("analytics.cPh")}</th><th>{t("analytics.cStag")}</th><th>{t("analytics.cDet")}</th></tr>
                </thead>
                <tbody>
                  {data.area_comparison.map((r) => {
                    const max = Math.max(...data.area_comparison.map((x) => x.detections), 1);
                    return (
                      <tr key={r.area} className="border-b last:border-0">
                        <td className="py-2.5 font-medium">{r.area}</td>
                        <td>{r.air_temp === null ? "—" : `${r.air_temp} °C`}</td>
                        <td>{r.humidity === null ? "—" : `${r.humidity} %`}</td>
                        <td>{r.ph ?? "—"}</td>
                        <td>{r.stagnation === null ? "—" : `${r.stagnation} ${t("ui.days")}`}</td>
                        <td>
                          <div className="flex items-center gap-2">
                            <div className="h-2 w-24 overflow-hidden rounded-full bg-muted"><div className="h-full bg-amber-500" style={{ width: `${(r.detections / max) * 100}%` }} /></div>
                            <span className="tabular-nums">{r.detections}</span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </ChartCard>

          <Notice tone="amber">
            {t("analytics.placeholder")}
          </Notice>
          <RiskCalculator />
        </div>
      )}
    </>
  );
}
