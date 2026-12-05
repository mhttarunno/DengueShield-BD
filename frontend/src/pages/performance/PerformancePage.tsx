import { CheckCircle2, Clock, FileSpreadsheet, FlaskConical, Timer } from "lucide-react";
import { useState } from "react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ChartCard, ErrorState, GridSkeleton, Notice, PageHeader, StatCard } from "@/components/shared";
import { ChartBody, Legend, RangeFilter, SERIES, axisProps, gridProps, tooltipProps } from "@/components/shared/charts";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/overlays";
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/primitives";
import { useLocations, usePerformance } from "@/hooks/queries";
import { errorMessage } from "@/lib/api";
import { downloadBlob } from "@/lib/export";
import { shortDate } from "@/lib/format";
import { useTranslation } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { api } from "@/services/api";
import type { PerformanceMetrics } from "@/types";
import { toast } from "sonner";
import { useDuration } from "../field-ops/FieldOpsDialogs";

type Key = keyof PerformanceMetrics;
// Which direction is better for each compared measure.
const COMPARE: { key: Key; label: string; kind: "hours" | "pct" | "index"; lowerIsBetter: boolean }[] = [
  { key: "median_response_hours", label: "perf.medianResponse", kind: "hours", lowerIsBetter: true },
  { key: "median_clear_hours", label: "perf.medianClear", kind: "hours", lowerIsBetter: true },
  { key: "within_sla_pct", label: "perf.withinSla", kind: "pct", lowerIsBetter: false },
  { key: "photo_proof_pct", label: "perf.photoProof", kind: "pct", lowerIsBetter: false },
  { key: "container_index", label: "perf.containerIndex", kind: "index", lowerIsBetter: true },
  { key: "breteau_index", label: "perf.breteauIndex", kind: "index", lowerIsBetter: true },
];

export default function PerformancePage() {
  const { t, tx, num, digits } = useTranslation();
  const dur = useDuration();
  const { data: meta } = useLocations();
  const [days, setDays] = useState(90);
  const [pilot, setPilot] = useState("LOC-DHK-MIR");
  const [exporting, setExporting] = useState(false);
  const params = { days, pilot: pilot === "none" ? undefined : pilot };
  const { data, isLoading, error, refetch } = usePerformance(params);

  const fmt = (v: number | null | undefined, kind: "hours" | "pct" | "index") =>
    v === null || v === undefined ? t("perf.none") : kind === "hours" ? dur(v) : kind === "pct" ? digits(`${Math.round(v)}%`) : digits(v.toFixed(1));

  const exportCsv = async () => {
    setExporting(true);
    try {
      downloadBlob(await api.exportPerformance(params), `dengueshield-response-performance-${days}d.csv`);
      toast.success(t("perf.exportDone"));
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setExporting(false);
    }
  };

  const o = data?.overall;
  return (
    <>
      <PageHeader
        title={t("perf.title")}
        description={t("perf.description")}
        actions={<Button variant="outline" onClick={exportCsv} disabled={!data || exporting}><FileSpreadsheet /> {t("perf.export")}</Button>}
      />

      <Card className="mb-5 flex flex-wrap items-center gap-3 p-4">
        <div className="w-full sm:w-72">
          <Select ariaLabel={t("perf.pilot")} value={pilot} onValueChange={setPilot}
            options={[{ value: "none", label: t("perf.noPilot") }, ...(meta?.locations ?? []).map((l) => ({ value: l.id, label: `${l.name}, ${tx(`areas.${l.area}`, l.area)}` }))]} />
        </div>
        <RangeFilter label={t("perf.period")} value={days} onChange={setDays}
          options={[{ value: 30, label: t("charts.d30") }, { value: 90, label: t("charts.d90") }, { value: 180, label: t("ranges.d180") }]} />
      </Card>

      {error ? <ErrorState error={error} onRetry={refetch} /> : isLoading || !data || !o ? <GridSkeleton count={4} /> : (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard label={t("perf.medianResponse")} value={fmt(o.median_response_hours, "hours")} icon={<Timer />} explanation={t("perf.medianResponseExpl")} index={0} />
            <StatCard label={t("perf.medianClear")} value={fmt(o.median_clear_hours, "hours")} icon={<Clock />} tone="blue" explanation={t("perf.medianClearExpl")} index={1} />
            <StatCard label={t("perf.withinSla")} value={fmt(o.within_sla_pct, "pct")} icon={<CheckCircle2 />} tone="amber" explanation={t("perf.withinSlaExpl")} index={2} />
            <StatCard label={t("perf.containerIndex")} value={fmt(o.container_index, "index")} icon={<FlaskConical />} tone="violet" explanation={t("perf.containerIndexExpl")} index={3} />
          </div>

          {data.pilot && (
            <Card>
              <CardHeader>
                <CardTitle>{t("perf.pilotVsRest")}</CardTitle>
                <CardDescription>{t("perf.pilotVsRestDesc")}</CardDescription>
              </CardHeader>
              <CardContent className="overflow-x-auto">
                <table className="w-full min-w-[32rem] text-sm">
                  <thead>
                    <tr className="border-b text-left text-xs text-muted-foreground">
                      <th className="py-2 pr-3 font-medium">{t("perf.measure")}</th>
                      <th className="py-2 pr-3 font-medium">{t("perf.pilotCol", { name: data.pilot.location_name })}</th>
                      <th className="py-2 pr-3 font-medium">{t("perf.restCol")}</th>
                      <th className="py-2 font-medium">{t("perf.diff")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {COMPARE.map((c) => {
                      const a = data.pilot!.metrics[c.key] as number | null;
                      const b = data.pilot!.rest[c.key] as number | null;
                      const delta = a !== null && b !== null ? a - b : null;
                      const verdict = delta === null || Math.abs(delta) < 0.05 * Math.max(Math.abs(b ?? 0), 1) ? "same" : (delta < 0) === c.lowerIsBetter ? "better" : "worse";
                      return (
                        <tr key={c.key} className="border-b last:border-0">
                          <td className="py-2 pr-3">{t(c.label as "perf.medianResponse")}</td>
                          <td className="py-2 pr-3 font-medium tabular-nums">{fmt(a, c.kind)}</td>
                          <td className="py-2 pr-3 tabular-nums">{fmt(b, c.kind)}</td>
                          <td className="py-2">
                            {delta !== null && (
                              <Badge variant={verdict === "better" ? "success" : verdict === "worse" ? "danger" : "muted"}>{t(`perf.${verdict}`)}</Badge>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </CardContent>
            </Card>
          )}

          <div className="grid gap-5 lg:grid-cols-2">
            <ChartCard title={t("perf.trend")} description={t("perf.trendDesc")}>
              <Legend items={[{ label: t("perf.allLocations"), color: SERIES.slate }, ...(data.pilot ? [{ label: t("perf.pilotSeries"), color: SERIES.primary }] : [])]} />
              <ChartBody empty={!data.weekly.length}>
                <ResponsiveContainer>
                  <LineChart data={data.weekly} margin={{ left: -15, right: 8, top: 8 }}>
                    <CartesianGrid {...gridProps} />
                    <XAxis dataKey="week_start" {...axisProps} tickFormatter={shortDate} minTickGap={24} />
                    <YAxis {...axisProps} />
                    <Tooltip {...tooltipProps} labelFormatter={(l) => shortDate(String(l))} formatter={(v) => (typeof v === "number" ? dur(v) : v)} />
                    <Line type="monotone" dataKey="all_median_response_hours" name={t("perf.allLocations")} stroke={SERIES.slate} strokeWidth={2} dot={false} connectNulls />
                    {data.pilot && <Line type="monotone" dataKey="pilot_median_response_hours" name={t("perf.pilotSeries")} stroke={SERIES.primary} strokeWidth={2.5} dot={{ r: 2.5 }} connectNulls />}
                  </LineChart>
                </ResponsiveContainer>
              </ChartBody>
            </ChartCard>
            <ChartCard title={t("perf.trendSla")} description={t("perf.withinSlaExpl")}>
              <Legend items={[{ label: t("perf.allLocations"), color: SERIES.slate }, ...(data.pilot ? [{ label: t("perf.pilotSeries"), color: SERIES.primary }] : [])]} />
              <ChartBody empty={!data.weekly.length}>
                <ResponsiveContainer>
                  <LineChart data={data.weekly} margin={{ left: -15, right: 8, top: 8 }}>
                    <CartesianGrid {...gridProps} />
                    <XAxis dataKey="week_start" {...axisProps} tickFormatter={shortDate} minTickGap={24} />
                    <YAxis {...axisProps} domain={[0, 100]} unit="%" />
                    <Tooltip {...tooltipProps} labelFormatter={(l) => shortDate(String(l))} formatter={(v) => (typeof v === "number" ? `${Math.round(v)}%` : v)} />
                    <Line type="monotone" dataKey="all_within_sla_pct" name={t("perf.allLocations")} stroke={SERIES.slate} strokeWidth={2} dot={false} connectNulls />
                    {data.pilot && <Line type="monotone" dataKey="pilot_within_sla_pct" name={t("perf.pilotSeries")} stroke={SERIES.primary} strokeWidth={2.5} dot={{ r: 2.5 }} connectNulls />}
                  </LineChart>
                </ResponsiveContainer>
              </ChartBody>
            </ChartCard>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>{t("perf.byLocation")}</CardTitle>
              <CardDescription>{t("perf.byLocationDesc")}</CardDescription>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              <table className="w-full min-w-[56rem] text-sm">
                <thead>
                  <tr className="border-b text-left text-xs text-muted-foreground">
                    <th className="py-2 pr-3 font-medium">{t("perf.location")}</th>
                    <th className="py-2 pr-3 font-medium">{t("perf.team")}</th>
                    <th className="py-2 pr-3 text-right font-medium">{t("perf.reports")}</th>
                    <th className="py-2 pr-3 text-right font-medium">{t("perf.open")}</th>
                    <th className="py-2 pr-3 text-right font-medium">{t("perf.medianResponse")}</th>
                    <th className="py-2 pr-3 text-right font-medium">{t("perf.medianClear")}</th>
                    <th className="py-2 pr-3 text-right font-medium">{t("perf.withinSla")}</th>
                    <th className="py-2 pr-3 text-right font-medium">{t("perf.containerIndex")}</th>
                    <th className="py-2 text-right font-medium">{t("perf.breteauIndex")}</th>
                  </tr>
                </thead>
                <tbody>
                  {data.by_location.map((r) => (
                    <tr key={r.location_id} className={cn("border-b last:border-0", r.is_pilot && "bg-primary/5")}>
                      <td className="py-2 pr-3">
                        <span className="font-medium">{r.location_name}</span>
                        {r.is_pilot && <Badge className="ml-2" variant="success">{t("perf.pilotBadge")}</Badge>}
                        <span className="block text-xs text-muted-foreground">{tx(`areas.${r.area}`, r.area)}</span>
                      </td>
                      <td className="py-2 pr-3 text-xs text-muted-foreground">{r.team_name}</td>
                      <td className="py-2 pr-3 text-right tabular-nums">{num(r.metrics.reports)}</td>
                      <td className="py-2 pr-3 text-right tabular-nums">{num(r.metrics.open)}</td>
                      <td className="py-2 pr-3 text-right tabular-nums">{fmt(r.metrics.median_response_hours, "hours")}</td>
                      <td className="py-2 pr-3 text-right tabular-nums">{fmt(r.metrics.median_clear_hours, "hours")}</td>
                      <td className="py-2 pr-3 text-right tabular-nums">{fmt(r.metrics.within_sla_pct, "pct")}</td>
                      <td className="py-2 pr-3 text-right tabular-nums">{fmt(r.metrics.container_index, "index")}</td>
                      <td className="py-2 text-right tabular-nums">{fmt(r.metrics.breteau_index, "index")}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="mt-3 text-xs text-muted-foreground">{t("perf.indicesNote")}</p>
            </CardContent>
          </Card>

          <Notice tone="amber">
            <p>{t("perf.whatsSimulated")}</p>
            <ul className="mt-1 list-disc space-y-0.5 pl-4 text-xs">{data.notes.map((n) => <li key={n}>{n}</li>)}</ul>
          </Notice>
        </div>
      )}
    </>
  );
}
