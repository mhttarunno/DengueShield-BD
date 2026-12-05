import { CloudRain, Download, ExternalLink, HeartPulse, Link2, TrendingUp, Trash2, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ChartCard, ConfirmDialog, ErrorState, GridSkeleton, Notice, PageHeader, StatCard } from "@/components/shared";
import { ChartBody, Legend, RangeFilter, SERIES, axisProps, gridProps, tooltipProps } from "@/components/shared/charts";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/overlays";
import { Badge, Card } from "@/components/ui/primitives";
import { useOpenDataMutations, useOpenDataSeries, useOpenDataSources } from "@/hooks/queries";
import { errorMessage } from "@/lib/api";
import { downloadBlob } from "@/lib/export";
import { formatDate, shortDate } from "@/lib/format";
import { useTranslation } from "@/lib/i18n";
import { api } from "@/services/api";
import type { OpenDataSource, OpenDataset } from "@/types";
import { toast } from "sonner";

function SourceCard({ src, areas }: { src: OpenDataSource; areas: string[] }) {
  const { t, locale } = useTranslation();
  const { importFile, clear } = useOpenDataMutations();
  const fileRef = useRef<HTMLInputElement>(null);
  const [confirm, setConfirm] = useState(false);
  const imp = src.last_import;

  const template = async (dataset: OpenDataset) => {
    try {
      downloadBlob(await api.openDataTemplate(dataset), `dengueshield-${dataset}-template.csv`);
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  return (
    <Card className="space-y-3 p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="flex size-9 items-center justify-center rounded-lg bg-muted">{src.key === "rainfall" ? <CloudRain className="size-4" /> : <HeartPulse className="size-4" />}</span>
          <div>
            <p className="font-medium">{src.label}</p>
            <p className="text-xs text-muted-foreground">{src.publisher}</p>
          </div>
        </div>
        <Badge variant={src.status === "imported" ? "success" : "warning"}>{src.status === "imported" ? t("openData.imported") : t("openData.simulated")}</Badge>
      </div>
      {src.status === "imported" && imp && (
        <div className="space-y-0.5 text-xs text-muted-foreground">
          <p>{t("openData.rows", { rows: src.rows })} · {t("openData.areasImported", { areas: src.areas.join(", ") })}</p>
          <p>{t("openData.lastImport", { file: imp.filename, from: formatDate(imp.from, locale), to: formatDate(imp.to, locale) })}</p>
        </div>
      )}
      <details className="text-xs text-muted-foreground">
        <summary className="cursor-pointer font-medium text-foreground">{t("openData.how")}</summary>
        <p className="mt-1.5">{src.how}</p>
        <p className="mt-1">{t("openData.format", { areas: areas.join(", ") })}</p>
        <a href={src.url} target="_blank" rel="noreferrer" className="mt-1.5 inline-flex items-center gap-1 text-primary hover:underline">
          <ExternalLink className="size-3" /> {t("openData.officialSource")}: {src.url.replace("https://", "")}
        </a>
      </details>
      <div className="flex flex-wrap gap-2">
        <input ref={fileRef} type="file" accept=".csv,text/csv" className="hidden"
          onChange={(e) => { const f = e.target.files?.[0]; if (f) importFile.mutate({ dataset: src.key, file: f }); e.target.value = ""; }} />
        <Button size="sm" onClick={() => fileRef.current?.click()} disabled={importFile.isPending}><Upload /> {t("openData.importCsv")}</Button>
        <Button size="sm" variant="outline" onClick={() => template(src.key)}><Download /> {t("openData.template")}</Button>
        {src.status === "imported" && <Button size="sm" variant="ghost" onClick={() => setConfirm(true)}><Trash2 /> {t("openData.clear")}</Button>}
      </div>
      <ConfirmDialog open={confirm} onOpenChange={setConfirm} title={t("openData.clear")} description={t("openData.clearConfirm", { label: src.label.toLowerCase() })}
        confirmLabel={t("openData.clear")} pending={clear.isPending} onConfirm={() => clear.mutate(src.key, { onSuccess: () => setConfirm(false) })} />
    </Card>
  );
}

export default function OpenDataPage() {
  const { t, tx, num, digits } = useTranslation();
  const [area, setArea] = useState("Dhaka");
  const [days, setDays] = useState(90);
  const sources = useOpenDataSources();
  const { data, isLoading, error, refetch } = useOpenDataSeries({ area, days });
  const s = data?.summary;
  const best = data?.best_lag;

  return (
    <>
      <PageHeader title={t("openData.title")} description={t("openData.description")} />

      <section className="mb-5">
        <h2 className="mb-2.5 text-sm font-semibold">{t("openData.sources")}</h2>
        {sources.error ? <ErrorState error={sources.error} onRetry={sources.refetch} /> : !sources.data ? <GridSkeleton count={2} className="h-40" /> : (
          <div className="grid gap-4 md:grid-cols-2">
            {sources.data.map((src) => <SourceCard key={src.key} src={src} areas={data?.areas ?? []} />)}
          </div>
        )}
      </section>

      <Card className="mb-5 flex flex-wrap items-center gap-3 p-4">
        <div className="w-full sm:w-56">
          <Select ariaLabel={t("openData.area")} value={area} onValueChange={setArea}
            options={(data?.areas ?? ["Dhaka"]).map((a) => ({ value: a, label: tx(`areas.${a}`, a) }))} />
        </div>
        <RangeFilter label={t("openData.period")} value={days} onChange={setDays}
          options={[{ value: 30, label: t("charts.d30") }, { value: 90, label: t("charts.d90") }, { value: 180, label: t("ranges.d180") }]} />
      </Card>

      {error ? <ErrorState error={error} onRetry={refetch} /> : isLoading || !data || !s ? <GridSkeleton count={4} /> : (
        <div className="space-y-5">
          <Notice tone={data.data_status === "imported" ? "green" : "amber"}>
            {data.data_status === "imported" ? t("openData.statusImported") : data.data_status === "mixed" ? t("openData.statusMixed") : t("openData.statusSimulated")}
          </Notice>

          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard label={t("openData.rain14")} value={s.rainfall_last_14d_mm ?? "–"} unit="mm" icon={<CloudRain />} tone="blue" index={0} />
            <StatCard label={t("openData.cases7")} value={s.cases_last_7d ?? "–"} icon={<HeartPulse />} tone="red" previous={s.cases_prev_7d} invert index={1} />
            <StatCard label={t("openData.casesChange")} value={s.cases_change_pct === null ? "–" : digits(`${s.cases_change_pct > 0 ? "+" : ""}${s.cases_change_pct}%`)}
              icon={<TrendingUp />} tone="amber" index={2} />
            <StatCard label={t("openData.bestLag")} value={best ? t("openData.bestLagValue", { weeks: best.lag_weeks }) : t("openData.noLag")} icon={<Link2 />} tone="violet"
              explanation={best && best.correlation !== null ? t("openData.bestLagExpl", { r: digits(best.correlation.toFixed(2)), n: best.weeks_used }) : undefined} index={3} />
          </div>

          <ChartCard title={t("openData.chart")} description={t("openData.chartDesc")}>
            <Legend items={[{ label: t("openData.rainfall"), color: SERIES.blue }, { label: t("openData.cases"), color: SERIES.red }]} />
            <ChartBody height={300} empty={!data.daily.length}>
              <ResponsiveContainer>
                <ComposedChart data={data.daily} margin={{ left: -10, right: 0, top: 8 }}>
                  <CartesianGrid {...gridProps} />
                  <XAxis dataKey="date" {...axisProps} tickFormatter={shortDate} minTickGap={28} />
                  <YAxis yAxisId="rain" {...axisProps} />
                  <YAxis yAxisId="cases" orientation="right" {...axisProps} />
                  <Tooltip {...tooltipProps} labelFormatter={(l) => shortDate(String(l))} />
                  <Bar yAxisId="rain" dataKey="rainfall_mm" name={t("openData.rainfall")} fill={SERIES.blue} opacity={0.55} radius={[2, 2, 0, 0]} />
                  <Line yAxisId="cases" type="monotone" dataKey="cases" name={t("openData.cases")} stroke={SERIES.red} strokeWidth={2} dot={false} connectNulls />
                </ComposedChart>
              </ResponsiveContainer>
            </ChartBody>
          </ChartCard>

          <ChartCard title={t("openData.lagTitle")} description={t("openData.lagDesc")}>
            <ChartBody height={240} empty={!data.lag_analysis.some((l) => l.correlation !== null)}>
              <ResponsiveContainer>
                <BarChart data={data.lag_analysis} margin={{ left: -15, right: 8, top: 8, bottom: 12 }}>
                  <CartesianGrid {...gridProps} />
                  <XAxis dataKey="lag_weeks" {...axisProps} tickFormatter={(v) => num(Number(v))}
                    label={{ value: t("openData.lagAxis"), position: "insideBottom", offset: -6, fontSize: 11, fill: "var(--muted-foreground)" }} />
                  <YAxis {...axisProps} domain={[-1, 1]} />
                  <Tooltip {...tooltipProps} formatter={(v) => (typeof v === "number" ? v.toFixed(2) : v)} labelFormatter={(l) => t("openData.bestLagValue", { weeks: Number(l) })} />
                  <Bar dataKey="correlation" name={t("openData.correlation")} radius={[3, 3, 0, 0]}>
                    {data.lag_analysis.map((l) => (
                      <Cell key={l.lag_weeks} fill={best && l.lag_weeks === best.lag_weeks ? SERIES.violet : SERIES.slate} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </ChartBody>
          </ChartCard>

          <Notice tone="blue">
            <ul className="list-disc space-y-0.5 pl-4 text-xs">{data.notes.map((n) => <li key={n}>{n}</li>)}</ul>
          </Notice>
        </div>
      )}
    </>
  );
}
