import { Download, FileSpreadsheet, FileText, Printer } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { EmptyState, ErrorState, LoadingState, PageHeader } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/overlays";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, Input, Label } from "@/components/ui/primitives";
import { useDevices, useLocations, useReport, useReportTypes } from "@/hooks/queries";
import { errorMessage } from "@/lib/api";
import { downloadBlob, reportToPdf } from "@/lib/export";
import { formatDateTime } from "@/lib/format";
import { useTranslation } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { api } from "@/services/api";
import type { ReportFilters } from "@/types";

const iso = (d: Date) => d.toISOString().slice(0, 10);
const cell = (v: unknown, locale: string) => (typeof v === "string" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(v) ? formatDateTime(v, locale) : String(v ?? "—"));
const PAGE = 25;

export default function ReportsPage() {
  const { t, locale } = useTranslation();
  const today = new Date();
  const [filters, setFilters] = useState<ReportFilters>({ type: "detections", start: iso(new Date(today.getTime() - 30 * 86400000)), end: iso(today) });
  const [page, setPage] = useState(0);
  const [exporting, setExporting] = useState(false);
  const { data: types } = useReportTypes();
  const { data: meta } = useLocations();
  const { data: devices } = useDevices();
  const { data, isLoading, error, refetch, isFetching } = useReport(filters);
  const set = (patch: Partial<ReportFilters>) => { setFilters((f) => ({ ...f, ...patch })); setPage(0); };
  const invalidRange = !!filters.start && !!filters.end && filters.start > filters.end;

  const exportCsv = async () => {
    if (exporting) return;
    setExporting(true);
    try {
      const blob = await api.exportCsv(filters);
      downloadBlob(blob, `dengueshield-${filters.type}-${filters.end}.csv`);
      toast.success(t("reports.csvDone"));
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setExporting(false);
    }
  };

  const rows = data?.rows ?? [];
  const pages = Math.ceil(rows.length / PAGE);

  return (
    <>
      <PageHeader
        title={t("reports.title")}
        description={t("reports.desc")}
        actions={
          <>
            <Button variant="outline" onClick={exportCsv} disabled={!data || exporting || invalidRange}><FileSpreadsheet /> {exporting ? t("reports.exporting") : t("reports.csv")}</Button>
            <Button onClick={() => data && reportToPdf(data)} disabled={!data || invalidRange}><Download /> {t("reports.pdf")}</Button>
          </>
        }
      />

      <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-6">
        {(types ?? []).map((rt) => (
          <button key={rt.key} onClick={() => set({ type: rt.key })} aria-pressed={filters.type === rt.key}
            className={cn("cursor-pointer rounded-lg border bg-card p-3 text-left transition-colors hover:bg-muted/50", filters.type === rt.key && "border-primary ring-2 ring-primary/20")}>
            <FileText className={cn("size-4", filters.type === rt.key ? "text-primary" : "text-muted-foreground")} />
            <p className="mt-1.5 text-sm font-medium">{rt.title}</p>
            <p className="line-clamp-2 text-xs text-muted-foreground" title={rt.description}>{rt.description}</p>
          </button>
        ))}
      </div>

      <Card className="mb-5 p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-1.5"><Label htmlFor="start">{t("reports.from")}</Label><Input id="start" type="date" value={filters.start} max={filters.end} onChange={(e) => set({ start: e.target.value })} /></div>
          <div className="space-y-1.5"><Label htmlFor="end">{t("reports.to")}</Label><Input id="end" type="date" value={filters.end} max={iso(today)} onChange={(e) => set({ end: e.target.value })} /></div>
          <div className="space-y-1.5"><Label>{t("reports.locationArea")}</Label>
            <Select ariaLabel={t("ui.area")} value={filters.area ?? "all"} onValueChange={(v) => set({ area: v === "all" ? undefined : v })} options={[{ value: "all", label: t("ui.allAreas") }, ...(meta?.areas ?? []).map((a) => ({ value: a, label: a }))]} />
          </div>
          <div className="space-y-1.5"><Label>{t("ui.device")}</Label>
            <Select ariaLabel={t("ui.device")} value={filters.device_id ?? "all"} onValueChange={(v) => set({ device_id: v === "all" ? undefined : v })} options={[{ value: "all", label: t("ui.allDevices") }, ...(devices?.items ?? []).map((d) => ({ value: d.id, label: `${d.id} · ${d.name}` }))]} />
          </div>
        </div>
        {invalidRange && <p role="alert" className="mt-2 text-xs text-red-600">{t("reports.invalidRange")}</p>}
      </Card>

      {error ? <ErrorState error={error} onRetry={refetch} /> : isLoading || !data ? <LoadingState /> : (
        <Card className={cn(isFetching && "opacity-70")}>
          <CardHeader className="flex-row flex-wrap items-start justify-between gap-3">
            <div>
              <CardTitle>{data.title}</CardTitle>
              <CardDescription>{data.description} · {t("reports.generated", { at: formatDateTime(data.generated_at, locale) })} · {data.filters.start} → {data.filters.end}</CardDescription>
            </div>
            <Button variant="ghost" size="sm" onClick={() => window.print()}><Printer /> {t("ui.print")}</Button>
          </CardHeader>
          <CardContent>
            <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4">
              {data.summary.map((s) => (
                <div key={s.label} className="rounded-lg bg-muted/60 p-3">
                  <p className="text-xs text-muted-foreground">{s.label}</p>
                  <p className="text-xl font-semibold tabular-nums">{s.value}</p>
                </div>
              ))}
            </div>
            {rows.length === 0 ? <EmptyState title={t("reports.emptyTitle")} description={t("reports.emptyDesc")} /> : (
              <>
                <div className="overflow-x-auto rounded-lg border">
                  <table className="w-full text-sm">
                    <thead className="bg-muted/50 text-left text-xs text-muted-foreground">
                      <tr>{data.columns.map((c) => <th key={c.key} className="whitespace-nowrap px-3 py-2">{c.label}</th>)}</tr>
                    </thead>
                    <tbody>
                      {rows.slice(page * PAGE, (page + 1) * PAGE).map((r, i) => (
                        <tr key={i} className="border-t">
                          {data.columns.map((c) => <td key={c.key} className="whitespace-nowrap px-3 py-2">{cell(r[c.key], locale)}</td>)}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="mt-3 flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">{t("reports.rows", { from: page * PAGE + 1, to: Math.min(rows.length, (page + 1) * PAGE), total: rows.length })}</span>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>{t("ui.previous")}</Button>
                    <Button variant="outline" size="sm" disabled={page + 1 >= pages} onClick={() => setPage((p) => p + 1)}>{t("ui.next")}</Button>
                  </div>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      )}
    </>
  );
}
