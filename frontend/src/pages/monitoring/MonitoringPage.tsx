import { Camera, Cpu, MapPin, Pause, Play } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { HistoryChart } from "@/components/shared/HistoryChart";
import { ReadingCard } from "@/components/shared/sensors";
import {
  DeviceStatusBadge, EmptyState, ErrorState, GridSkeleton, KeyValue, LoadingState, Notice, OriginBadge, PageHeader,
} from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/overlays";
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/primitives";
import { useSettings } from "@/context/settings";
import { useDevice, useHistory, useLive, useLocations, useSensors } from "@/hooks/queries";
import { timeAgo } from "@/lib/format";
import { useTranslation, type TKey } from "@/lib/i18n";
import { cn, titleCase } from "@/lib/utils";

const RANGES: { value: string; key: TKey }[] = [
  { value: "6", key: "ranges.h6" }, { value: "24", key: "ranges.h24" }, { value: "72", key: "ranges.h72" }, { value: "168", key: "ranges.h168" },
];

export default function MonitoringPage() {
  const { settings, update } = useSettings();
  const { t, tx, isBn, locale } = useTranslation();
  const ago = (iso: string) => timeAgo(iso, locale);
  const [area, setArea] = useState("all");
  const [location, setLocation] = useState("all");
  const [sensor, setSensor] = useState("all");
  const [hours, setHours] = useState("24");
  const [deviceId, setDeviceId] = useState<string | null>(null);
  const [selectedSensor, setSelectedSensor] = useState<string | null>(null);

  const { data: meta } = useLocations();
  const { data: catalog } = useSensors();
  const live = useLive({ area, location_id: location, sensor });
  const devices = live.data?.devices ?? [];

  useEffect(() => {
    if (devices.length && (!deviceId || !devices.some((d) => d.device_id === deviceId))) setDeviceId(devices[0].device_id);
  }, [devices, deviceId]);

  const current = devices.find((d) => d.device_id === deviceId);
  const activeSensor = selectedSensor && current?.readings.some((r) => r.key === selectedSensor) ? selectedSensor : current?.readings[0]?.key;
  const history = useHistory({ device_id: deviceId, sensor: activeSensor, hours: Number(hours), points: 72 }, !!deviceId && !!activeSensor);
  const detail = useDevice(deviceId ?? undefined);
  const defs = useMemo(() => Object.fromEntries((catalog ?? []).map((c) => [c.key, c])), [catalog]);

  const locOptions = (meta?.locations ?? []).filter((l) => area === "all" || l.area === area);
  const ranges = RANGES.map((r) => ({ value: r.value, label: t(r.key) }));
  const sensorName = (key: string, label: string) => (isBn ? tx(`sensors.${key}`, label) : label);
  const series = history.data?.series[0];

  return (
    <>
      <PageHeader
        title={t("mon.title")}
        description={t("mon.desc")}
        actions={
          <Button variant={settings.liveUpdates ? "outline" : "default"} onClick={() => update({ liveUpdates: !settings.liveUpdates })}>
            {settings.liveUpdates ? <><Pause /> {t("mon.pause")}</> : <><Play /> {t("mon.resume")}</>}
          </Button>
        }
      />

      <Card className="mb-5 p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <Select ariaLabel={t("ui.area")} value={area} onValueChange={(v) => { setArea(v); setLocation("all"); }}
            options={[{ value: "all", label: t("ui.allAreas") }, ...(meta?.areas ?? []).map((a) => ({ value: a, label: a }))]} />
          <Select ariaLabel={t("ui.location")} value={location} onValueChange={setLocation}
            options={[{ value: "all", label: t("ui.allLocations") }, ...locOptions.map((l) => ({ value: l.id, label: l.name }))]} />
          <Select ariaLabel={t("ui.device")} value={deviceId ?? ""} onValueChange={setDeviceId} placeholder={t("ui.selectDevice")}
            options={devices.map((d) => ({ value: d.device_id, label: `${d.device_id} · ${d.device_name}` }))} />
          <Select ariaLabel={t("mon.sensorType")} value={sensor} onValueChange={(v) => { setSensor(v); setSelectedSensor(v === "all" ? null : v); }}
            options={[{ value: "all", label: t("mon.allSensors") }, ...(catalog ?? []).map((c) => ({ value: c.key, label: sensorName(c.key, c.label) }))]} />
          <Select ariaLabel={t("ui.dateRange")} value={hours} onValueChange={setHours} options={ranges} />
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <span className={cn("size-2 rounded-full", settings.liveUpdates ? "animate-pulse bg-emerald-500" : "bg-slate-400")} />
          {settings.liveUpdates ? t("mon.liveEvery", { s: settings.refreshSeconds }) : t("mon.paused")}
          {live.data && <span>{t("mon.lastUpdate", { ago: ago(live.data.generated_at) })}</span>}
          <span>{t("mon.matching", { n: devices.length })}</span>
        </div>
      </Card>

      {live.error ? <ErrorState error={live.error} onRetry={live.refetch} /> : live.isLoading ? <GridSkeleton count={8} /> : devices.length === 0 ? (
        <EmptyState title={t("mon.emptyTitle")} description={t("mon.emptyDesc")} />
      ) : (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-[300px_1fr]">
          <Card className="h-fit xl:sticky xl:top-4">
            <CardHeader><CardTitle>{t("mon.devices")}</CardTitle><CardDescription>{t("mon.devicesDesc")}</CardDescription></CardHeader>
            <CardContent className="max-h-[70vh] space-y-1.5 overflow-y-auto scroll-thin">
              {devices.map((d) => (
                <button key={d.device_id} onClick={() => setDeviceId(d.device_id)} aria-pressed={d.device_id === deviceId}
                  className={cn("w-full cursor-pointer rounded-lg border p-3 text-left transition-colors hover:bg-muted/60", d.device_id === deviceId && "border-primary bg-accent/60")}>
                  <div className="flex items-start justify-between gap-2">
                    <span className="min-w-0 text-sm font-medium [overflow-wrap:anywhere]">{d.device_name}</span>
                    <span className="flex shrink-0 flex-col items-end gap-1"><DeviceStatusBadge status={d.status} /><OriginBadge demo={d.demo} /></span>
                  </div>
                  <p className="mt-0.5 text-xs text-muted-foreground">{d.device_id} · {d.area}</p>
                  {d.warnings > 0 && <Badge variant="warning" className="mt-1.5">{t("mon.attention", { n: d.warnings })}</Badge>}
                </button>
              ))}
            </CardContent>
          </Card>

          {current && (
            <div className="min-w-0 space-y-6">
              <Card className="p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-lg font-semibold">{current.device_name}</h3>
                      <DeviceStatusBadge status={current.status} />
                      <OriginBadge demo={current.demo} />
                    </div>
                    <p className="mt-1 flex items-center gap-1 text-sm text-muted-foreground"><MapPin className="size-3.5" /> {current.location_name}, {current.area} · {current.device_id}</p>
                  </div>
                  <Button variant="outline" size="sm" asChild><Link to={`/devices/${current.device_id}`}><Cpu /> {t("mon.details")}</Link></Button>
                </div>
                {current.status === "offline" && <div className="mt-3"><Notice tone="red">{t("mon.offline", { ago: ago(current.last_seen) })}</Notice></div>}
                {current.status === "maintenance" && <div className="mt-3"><Notice>{t("mon.maintenance")}</Notice></div>}
              </Card>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 2xl:grid-cols-4">
                {current.readings.map((r) => (
                  <ReadingCard key={r.key} reading={r} def={defs[r.key]} selected={r.key === activeSensor} onSelect={() => setSelectedSensor(r.key)} />
                ))}
              </div>

              <div className="grid grid-cols-1 gap-6 2xl:grid-cols-3">
                <Card className="2xl:col-span-2">
                  <CardHeader>
                    <CardTitle>{series ? sensorName(series.key, series.label) : t("mon.history")} — {ranges.find((r) => r.value === hours)?.label}</CardTitle>
                    <CardDescription>{t("mon.band")} {series && t("ui.minAvgMax", { min: series.min, avg: series.avg, max: series.max })}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    {series ? <HistoryChart series={series} hours={Number(hours)} /> : <LoadingState rows={1} />}
                    {activeSensor && defs[activeSensor] && (
                      <p className="mt-3 rounded-md bg-muted/60 p-3 text-xs text-muted-foreground"><b className="text-foreground">{t("ui.whyMatters")}</b> {defs[activeSensor].importance} <b className="text-foreground">{t("ui.limitation")}</b> {defs[activeSensor].limitation}</p>
                    )}
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader><CardTitle>{t("mon.context")}</CardTitle><CardDescription>{t("mon.contextDesc")}</CardDescription></CardHeader>
                  <CardContent className="divide-y">
                    {detail.data ? (
                      <>
                        <KeyValue label={t("mon.ctx.placement")} value={titleCase(detail.data.site_context.placement)} />
                        <KeyValue label={t("mon.ctx.container")} value={detail.data.site_context.covered ? t("mon.ctx.covered") : t("mon.ctx.uncovered")} />
                        <KeyValue label={t("mon.ctx.sun")} value={titleCase(detail.data.site_context.sun_exposure)} />
                        <KeyValue label={t("mon.ctx.drainage")} value={titleCase(detail.data.site_context.drainage)} />
                        <KeyValue label={t("mon.ctx.stagnation")} value={titleCase(detail.data.site_context.stagnation_status)} />
                        <KeyValue label={t("mon.ctx.material")} value={titleCase(detail.data.site_context.container_material)} />
                        <KeyValue label={t("mon.ctx.rainfall")} value={detail.data.site_context.last_rainfall} />
                        <KeyValue label={t("mon.ctx.accumulation")} value={titleCase(detail.data.site_context.water_accumulation)} />
                        <KeyValue label={t("ui.camera")} value={<span className="inline-flex items-center gap-1"><Camera className="size-3.5" />{tx(`camera.${detail.data.camera_status}`, titleCase(detail.data.camera_status))}</span>} />
                      </>
                    ) : <LoadingState rows={2} />}
                  </CardContent>
                </Card>
              </div>
            </div>
          )}
        </div>
      )}
    </>
  );
}
