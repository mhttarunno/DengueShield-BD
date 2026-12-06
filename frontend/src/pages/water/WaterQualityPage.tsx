import { Droplets, FlaskConical, Scale } from "lucide-react";
import { useState } from "react";
import { HistoryChart } from "@/components/shared/HistoryChart";
import { RiskBreakdown } from "@/components/shared/RiskBreakdown";
import { sensorIcon } from "@/components/shared/sensors";
import { DeviceStatusBadge, ErrorState, GridSkeleton, InfoTip, Notice, OriginBadge, PageHeader, ReadingBadge } from "@/components/shared";
import { Select } from "@/components/ui/overlays";
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle, Progress } from "@/components/ui/primitives";
import { useWaterQuality } from "@/hooks/queries";
import { formatValue } from "@/lib/format";
import { useTranslation, type TKey } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const RANGES: { value: string; key: TKey }[] = [{ value: "24", key: "ranges.h24" }, { value: "72", key: "ranges.h72" }, { value: "168", key: "ranges.h168" }];
const COLORS = ["#146c43", "#2563eb", "#f59e0b", "#8b5cf6", "#0ea5e9", "#ef4444"];

export default function WaterQualityPage() {
  const { t, tx, isBn } = useTranslation();
  const q = (v: string) => tx(`quality.${v}`, v);
  const sensorName = (key: string, label: string) => (isBn ? tx(`sensors.${key}`, label) : label);
  const [deviceId, setDeviceId] = useState<string>("");
  const [hours, setHours] = useState("24");
  const { data, isLoading, error, refetch } = useWaterQuality({ device_id: deviceId || undefined, hours: Number(hours) });
  const selectedId = deviceId || data?.history_device_id || "";
  const device = data?.devices.find((d) => d.device_id === selectedId);

  return (
    <>
      <PageHeader
        title={t("water.title")}
        description={t("water.desc")}
      />
      {error ? <ErrorState error={error} onRetry={refetch} /> : isLoading || !data ? <GridSkeleton /> : (
        <div className="space-y-6">
          <Notice tone="blue" icon={<Scale />}>
            <b>{t("water.distinction")}</b> {data.disclaimer}
          </Notice>

          <Card className="p-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_200px]">
              <Select ariaLabel={t("ui.device")} value={selectedId} onValueChange={setDeviceId}
                options={data.devices.map((d) => ({ value: d.device_id, label: `${d.device_name} · ${d.area}` }))} />
              <Select ariaLabel={t("ui.range")} value={hours} onValueChange={setHours} options={RANGES.map((r) => ({ value: r.value, label: t(r.key) }))} />
            </div>
          </Card>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5">
            {data.devices.map((d) => (
              <button key={d.device_id} onClick={() => setDeviceId(d.device_id)} aria-pressed={d.device_id === selectedId}
                className={cn("cursor-pointer rounded-lg border bg-card p-3 text-left transition-colors hover:border-primary/40", d.device_id === selectedId && "border-primary ring-2 ring-primary/20")}>
                <div className="flex items-start justify-between gap-2">
                  <span className="min-w-0 text-sm font-medium [overflow-wrap:anywhere]">{d.device_name}</span>
                  <span className="flex shrink-0 flex-col items-end gap-1"><DeviceStatusBadge status={d.status} /><OriginBadge demo={d.demo} /></span>
                </div>
                <div className="mt-2 flex items-center justify-between text-xs text-muted-foreground">
                  <span>{t("water.quality")} <b className="text-foreground">{q(d.quality_label)}</b> ({d.quality_index})</span>
                  <span>{q(d.clarity)}</span>
                </div>
                <Progress value={d.quality_index} className="mt-1.5 h-1.5" indicatorClassName={d.quality_index >= 80 ? "bg-emerald-500" : d.quality_index >= 55 ? "bg-amber-500" : "bg-red-500"} />
              </button>
            ))}
          </div>

          {device && (
            <>
              <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2"><FlaskConical className="size-4 text-primary" /> {t("water.summary")}</CardTitle>
                    <CardDescription>{device.device_name} · {device.location_name}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center gap-4">
                      <div className="flex size-20 flex-col items-center justify-center rounded-full border-4 border-primary/20">
                        <span className="text-2xl font-bold">{device.quality_index}</span>
                        <span className="text-[10px] text-muted-foreground">{t("water.index")}</span>
                      </div>
                      <div>
                        <Badge variant={device.quality_index >= 80 ? "success" : device.quality_index >= 55 ? "warning" : "danger"}>{t("water.qualityBadge", { label: q(device.quality_label) })}</Badge>
                        <p className="mt-2 text-sm text-muted-foreground">{device.summary}</p>
                      </div>
                    </div>
                    <p className="text-xs text-muted-foreground">{t("water.indexNote")}</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2"><Droplets className="size-4 text-amber-600" /> {t("water.suitability")}</CardTitle>
                    <CardDescription>{device.suitability_note}</CardDescription>
                  </CardHeader>
                  <CardContent><RiskBreakdown risk={device.breeding_suitability} compact /></CardContent>
                </Card>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {device.parameters.map((p) => {
                  const Icon = sensorIcon(p.key);
                  return (
                    <Card key={p.key} className={cn("p-4", p.future && "border-dashed bg-muted/30")}>
                      <div className="flex items-center justify-between gap-2">
                        <span className="flex items-center gap-2 text-sm font-medium"><Icon className="size-4 text-primary" /> {sensorName(p.key, p.label)}</span>
                        <InfoTip text={<><b>{t("ui.limitation")}</b> {p.limitation}</>} />
                      </div>
                      <p className="mt-2 text-xl font-semibold tabular-nums">
                        {p.key === "clarity" ? q(device.clarity) : p.future ? t("water.future") : p.status === "not_installed" ? t("water.notInstalled") : formatValue(p.value, p.unit)}
                      </p>
                      <div className="mt-1">
                        {["normal", "warning", "critical"].includes(p.status) ? <ReadingBadge status={p.status} /> : <Badge variant="muted">{p.future ? t("water.planned") : p.status === "derived" ? t("water.derived") : t("water.optional")}</Badge>}
                      </div>
                      <p className="mt-2 text-xs text-muted-foreground">{p.description}</p>
                      <p className="mt-1 text-xs text-muted-foreground"><b className="text-foreground">{t("ui.whyMatters")}</b> {p.importance}</p>
                    </Card>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                {data.history.map((s, i) => (
                  <Card key={s.key}>
                    <CardHeader><CardTitle>{sensorName(s.key, s.label)} ({s.unit})</CardTitle><CardDescription>{t("ui.minAvgMax", { min: s.min, avg: s.avg, max: s.max })}</CardDescription></CardHeader>
                    <CardContent><HistoryChart series={s} height={200} color={COLORS[i % COLORS.length]} hours={Number(hours)} /></CardContent>
                  </Card>
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </>
  );
}
