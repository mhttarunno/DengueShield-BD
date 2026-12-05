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
import { CHART, RISK_COLORS, RISK_LABEL } from "@/lib/status";
import { RiskCalculator } from "./RiskCalculator";

const SPECIES_COLORS: Record<string, string> = { aedes_aegypti: "#dc2626", aedes_albopictus: "#f97316", culex: "#2563eb", anopheles: "#8b5cf6", unknown: "#94a3b8" };
const RANGES = [{ value: "7", label: "Last 7 days" }, { value: "30", label: "Last 30 days" }, { value: "90", label: "Last 90 days" }, { value: "180", label: "Last 6 months" }];
const axis = { fontSize: 11, stroke: "var(--muted-foreground)" };
const grid = <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />;

export default function AnalyticsPage() {
  const [days, setDays] = useState("30");
  const [area, setArea] = useState("all");
  const { data: meta } = useLocations();
  const { data, isLoading, error, refetch, isFetching } = useAnalytics({ days: Number(days), area });

  return (
    <>
      <PageHeader
        title="Environmental Analytics & Risk Assessment"
        description="Trends across detections, species, breeding sources and environmental conditions."
        actions={
          <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto">
            <Select className="sm:w-40" ariaLabel="Date range" value={days} onValueChange={setDays} options={RANGES} />
            <Select className="sm:w-40" ariaLabel="Area" value={area} onValueChange={setArea} options={[{ value: "all", label: "All areas" }, ...(meta?.areas ?? []).map((a) => ({ value: a, label: a }))]} />
          </div>
        }
      />
      {error ? <ErrorState error={error} onRetry={refetch} /> : isLoading || !data ? <GridSkeleton count={8} className="h-64" /> : (
        <div className={isFetching ? "space-y-6 opacity-70 transition-opacity" : "space-y-6 transition-opacity"}>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Inspections / checks" value={data.totals.inspections} icon={<ScanSearch />} explanation={`In the selected ${RANGES.find((r) => r.value === days)?.label.toLowerCase()}.`} />
            <StatCard label="Larvae-positive checks" value={data.totals.larvae_detections} icon={<Bug />} tone="amber" explanation={`${data.totals.inspections ? Math.round((data.totals.larvae_detections / data.totals.inspections) * 100) : 0}% positivity rate.`} />
            <StatCard label="Larvae counted" value={data.totals.larvae_counted} icon={<Sigma />} tone="blue" explanation="Sum of estimated larvae across all checks." />
            <StatCard label="Aedes identifications" value={data.totals.aedes_detections} icon={<ShieldAlert />} tone="red" explanation="Detections of the two dengue vector species." />
          </div>

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
            <ChartCard title="Larvae detection trend" description="Larvae-positive checks and total inspections" className="xl:col-span-2">
              <div className="h-72">
                <ResponsiveContainer>
                  <AreaChart data={data.larvae_trend} margin={{ left: -20, right: 8 }}>
                    {grid}
                    <XAxis dataKey="date" tickFormatter={shortDate} {...axis} minTickGap={20} />
                    <YAxis allowDecimals={false} {...axis} />
                    <Tooltip contentStyle={tooltipStyle} labelFormatter={(l) => shortDate(String(l))} />
                    <Legend />
                    <Area type="monotone" dataKey="inspections" name="Inspections" stroke="#146c43" fill="#146c43" fillOpacity={0.12} strokeWidth={2} />
                    <Area type="monotone" dataKey="detections" name="Larvae-positive" stroke="#f59e0b" fill="#f59e0b" fillOpacity={0.25} strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>
            <ChartCard title="Mosquito species distribution" info="Only Aedes aegypti and Aedes albopictus transmit dengue.">
              {data.species_distribution.length === 0 ? <EmptyState title="No species data" /> : (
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
            <ChartCard title="Temperature & humidity trends" description="Daily averages across active devices">
              <div className="h-64">
                <ResponsiveContainer>
                  <LineChart data={data.environment_trend} margin={{ left: -15, right: 8 }}>
                    {grid}
                    <XAxis dataKey="date" tickFormatter={shortDate} {...axis} minTickGap={20} />
                    <YAxis yAxisId="t" {...axis} unit="°" domain={[(m: number) => Math.floor(m - 2), (m: number) => Math.ceil(m + 2)]} />
                    <YAxis yAxisId="h" orientation="right" {...axis} unit="%" domain={[(m: number) => Math.floor(m - 5), (m: number) => Math.min(100, Math.ceil(m + 5))]} />
                    <Tooltip contentStyle={tooltipStyle} labelFormatter={(l) => shortDate(String(l))} />
                    <Legend />
                    <Line yAxisId="t" dataKey="air_temp" name="Temperature (°C)" stroke="#f97316" dot={false} strokeWidth={2} />
                    <Line yAxisId="h" dataKey="humidity" name="Humidity (%)" stroke="#2563eb" dot={false} strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>
            <ChartCard title="Water pH & turbidity trends" description="Daily averages across water probes">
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
                    <Line yAxisId="n" dataKey="turbidity" name="Turbidity (NTU)" stroke="#a16207" dot={false} strokeWidth={2} />
                    <Line yAxisId="n" dataKey="rainfall" name="Rainfall (mm)" stroke="#0ea5e9" dot={false} strokeWidth={1.5} strokeDasharray="4 3" />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>
          </div>

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
            <ChartCard title="Breeding source distribution" description="Larvae-positive checks by container type">
              <div className="h-72">
                <ResponsiveContainer>
                  <BarChart data={data.source_distribution} layout="vertical" margin={{ left: 30 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" horizontal={false} />
                    <XAxis type="number" allowDecimals={false} {...axis} />
                    <YAxis type="category" dataKey="name" width={110} {...axis} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Bar dataKey="count" name="Positive checks" fill="#10b981" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>
            <ChartCard title="Risk distribution" description="Current breeding sites by placeholder risk level">
              <div className="h-72">
                <ResponsiveContainer>
                  <BarChart data={data.risk_distribution.map((r) => ({ ...r, label: RISK_LABEL[r.level] }))} margin={{ left: -20 }}>
                    {grid}
                    <XAxis dataKey="label" {...axis} />
                    <YAxis allowDecimals={false} {...axis} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Bar dataKey="count" name="Sites" radius={[4, 4, 0, 0]}>
                      {data.risk_distribution.map((r) => <Cell key={r.level} fill={RISK_COLORS[r.level]} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>
            <ChartCard title="Location-wise detections" description="Top locations by larvae-positive checks">
              <div className="h-72">
                <ResponsiveContainer>
                  <BarChart data={data.location_detections} layout="vertical" margin={{ left: 40 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" horizontal={false} />
                    <XAxis type="number" allowDecimals={false} {...axis} />
                    <YAxis type="category" dataKey="location" width={130} {...axis} tick={{ fontSize: 10 }} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Bar dataKey="count" name="Detections" fill="#f59e0b" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>
          </div>

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            <ChartCard title="Monthly detection statistics" description="Last 6 months — note the monsoon-season peak (simulated seasonality)">
              <div className="h-72">
                <ResponsiveContainer>
                  <BarChart data={data.monthly} margin={{ left: -20 }}>
                    {grid}
                    <XAxis dataKey="month" {...axis} />
                    <YAxis allowDecimals={false} {...axis} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Legend />
                    <Bar dataKey="inspections" name="Inspections" fill="#146c43" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="larvae" name="Larvae-positive" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="aedes" name="Aedes" fill="#dc2626" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>
            <ChartCard title="Device activity" description="24-hour uptime and detections per device">
              <div className="h-72">
                <ResponsiveContainer>
                  <BarChart data={data.device_activity} margin={{ left: -20, bottom: 30 }}>
                    {grid}
                    <XAxis dataKey="device_id" {...axis} angle={-35} textAnchor="end" interval={0} tick={{ fontSize: 9 }} />
                    <YAxis {...axis} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Legend verticalAlign="top" />
                    <Bar dataKey="uptime" name="Uptime %" fill="#2563eb" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="detections" name="Detections" fill="#10b981" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>
          </div>

          <ChartCard title="Environmental parameter comparison by area" description="Today's simulated averages per area">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-sm">
                <thead className="text-left text-xs text-muted-foreground">
                  <tr className="border-b"><th className="py-2">Area</th><th>Avg air temp</th><th>Avg humidity</th><th>Avg water pH</th><th>Avg stagnation</th><th>Larvae detections</th></tr>
                </thead>
                <tbody>
                  {data.area_comparison.map((r) => {
                    const max = Math.max(...data.area_comparison.map((x) => x.detections), 1);
                    return (
                      <tr key={r.area} className="border-b last:border-0">
                        <td className="py-2.5 font-medium">{r.area}</td>
                        <td>{r.air_temp ?? "—"} °C</td>
                        <td>{r.humidity ?? "—"} %</td>
                        <td>{r.ph ?? "—"}</td>
                        <td>{r.stagnation ?? "—"} {r.stagnation !== null && "days"}</td>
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
            The risk score below is a <b>transparent placeholder</b> that adds up weighted factors. It is not an epidemiologically validated dengue prediction model and must not be used to estimate disease cases.
          </Notice>
          <RiskCalculator />
        </div>
      )}
    </>
  );
}
