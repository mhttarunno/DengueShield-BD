import { Droplets, FlaskConical, Scale } from "lucide-react";
import { useState } from "react";
import { HistoryChart } from "@/components/shared/HistoryChart";
import { RiskBreakdown } from "@/components/shared/RiskBreakdown";
import { sensorIcon } from "@/components/shared/sensors";
import { DeviceStatusBadge, ErrorState, GridSkeleton, InfoTip, Notice, PageHeader, ReadingBadge } from "@/components/shared";
import { Select } from "@/components/ui/overlays";
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle, Progress } from "@/components/ui/primitives";
import { useWaterQuality } from "@/hooks/queries";
import { formatValue } from "@/lib/format";
import { cn } from "@/lib/utils";

const RANGES = [{ value: "24", label: "Last 24 hours" }, { value: "72", label: "Last 3 days" }, { value: "168", label: "Last 7 days" }];
const COLORS = ["#146c43", "#2563eb", "#f59e0b", "#8b5cf6", "#0ea5e9", "#ef4444"];

export default function WaterQualityPage() {
  const [deviceId, setDeviceId] = useState<string>("");
  const [hours, setHours] = useState("24");
  const { data, isLoading, error, refetch } = useWaterQuality({ device_id: deviceId || undefined, hours: Number(hours) });
  const selectedId = deviceId || data?.history_device_id || "";
  const device = data?.devices.find((d) => d.device_id === selectedId);

  return (
    <>
      <PageHeader
        title="Water Quality Monitoring"
        description="Water indicators from devices with water probes. Water quality and mosquito breeding suitability are shown separately because they are not the same thing."
      />
      {error ? <ErrorState error={error} onRetry={refetch} /> : isLoading || !data ? <GridSkeleton /> : (
        <div className="space-y-6">
          <Notice tone="blue" icon={<Scale />}>
            <b>Important distinction:</b> {data.disclaimer}
          </Notice>

          <Card className="p-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_200px]">
              <Select ariaLabel="Device" value={selectedId} onValueChange={setDeviceId}
                options={data.devices.map((d) => ({ value: d.device_id, label: `${d.device_name} · ${d.area}` }))} />
              <Select ariaLabel="Range" value={hours} onValueChange={setHours} options={RANGES} />
            </div>
          </Card>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5">
            {data.devices.map((d) => (
              <button key={d.device_id} onClick={() => setDeviceId(d.device_id)}
                className={cn("cursor-pointer rounded-lg border bg-card p-3 text-left transition-colors hover:border-primary/40", d.device_id === selectedId && "border-primary ring-2 ring-primary/20")}>
                <div className="flex items-start justify-between gap-2">
                  <span className="min-w-0 text-sm font-medium [overflow-wrap:anywhere]">{d.device_name}</span>
                  <DeviceStatusBadge status={d.status} />
                </div>
                <div className="mt-2 flex items-center justify-between text-xs text-muted-foreground">
                  <span>Quality: <b className="text-foreground">{d.quality_label}</b> ({d.quality_index})</span>
                  <span>{d.clarity}</span>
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
                    <CardTitle className="flex items-center gap-2"><FlaskConical className="size-4 text-primary" /> Water Quality Summary</CardTitle>
                    <CardDescription>{device.device_name} · {device.location_name}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center gap-4">
                      <div className="flex size-20 flex-col items-center justify-center rounded-full border-4 border-primary/20">
                        <span className="text-2xl font-bold">{device.quality_index}</span>
                        <span className="text-[10px] text-muted-foreground">index</span>
                      </div>
                      <div>
                        <Badge variant={device.quality_index >= 80 ? "success" : device.quality_index >= 55 ? "warning" : "danger"}>{device.quality_label} water quality</Badge>
                        <p className="mt-2 text-sm text-muted-foreground">{device.summary}</p>
                      </div>
                    </div>
                    <p className="text-xs text-muted-foreground">The quality index is a simple demo indicator (100 minus penalties for readings outside expected ranges). It describes the water, not mosquito risk.</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2"><Droplets className="size-4 text-amber-600" /> Potential Breeding Suitability</CardTitle>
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
                        <span className="flex items-center gap-2 text-sm font-medium"><Icon className="size-4 text-primary" /> {p.label}</span>
                        <InfoTip text={<><b>Limitation:</b> {p.limitation}</>} />
                      </div>
                      <p className="mt-2 text-xl font-semibold tabular-nums">
                        {p.key === "clarity" ? device.clarity : p.future ? "Future integration" : p.status === "not_installed" ? "Not installed" : formatValue(p.value, p.unit)}
                      </p>
                      <div className="mt-1">
                        {["normal", "warning", "critical"].includes(p.status) ? <ReadingBadge status={p.status} /> : <Badge variant="muted">{p.future ? "Planned" : p.status === "derived" ? "Derived" : "Optional sensor"}</Badge>}
                      </div>
                      <p className="mt-2 text-xs text-muted-foreground">{p.description}</p>
                      <p className="mt-1 text-xs text-muted-foreground"><b className="text-foreground">Why it matters:</b> {p.importance}</p>
                    </Card>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                {data.history.map((s, i) => (
                  <Card key={s.key}>
                    <CardHeader><CardTitle>{s.label} ({s.unit})</CardTitle><CardDescription>Min {s.min} · Avg {s.avg} · Max {s.max}</CardDescription></CardHeader>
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
