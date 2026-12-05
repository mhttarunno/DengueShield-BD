import { Battery, BatteryLow, Camera, CameraOff, Eye, MapPin, MoreVertical, Pencil, Plus, Search, Signal, Trash2 } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { sensorIcon } from "@/components/shared/sensors";
import { DeviceStatusBadge, EmptyState, ErrorState, GridSkeleton, PageHeader } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, Select, Tooltip } from "@/components/ui/overlays";
import { Badge, Card, Input, Progress } from "@/components/ui/primitives";
import { useDevices, useLocations } from "@/hooks/queries";
import { timeAgo } from "@/lib/format";
import { useTranslation } from "@/lib/i18n";
import { titleCase } from "@/lib/utils";
import type { Device } from "@/types";
import { ConfirmRemoveDialog, DeviceFormDialog } from "./DeviceForm";

export function batteryColor(b: number) {
  return b < 20 ? "bg-red-500" : b < 50 ? "bg-amber-500" : "bg-emerald-500";
}

function DeviceCard({ d, onEdit, onRemove }: { d: Device; onEdit: () => void; onRemove: () => void }) {
  const navigate = useNavigate();
  const { t, tx, isBn, locale } = useTranslation();
  return (
    <Card className="flex flex-col p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <Link to={`/devices/${d.id}`} className="touch-hit block font-medium [overflow-wrap:anywhere] hover:text-primary">{d.name}</Link>
          <p className="text-xs text-muted-foreground">{d.id} · {tx(`deviceType.${d.type}`, d.type_label.split(" (")[0])}</p>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild><Button variant="ghost" size="icon-sm" aria-label={t("devices.actionsFor", { id: d.id })}><MoreVertical /></Button></DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuItem onSelect={() => navigate(`/devices/${d.id}`)}><Eye /> {t("devices.view")}</DropdownMenuItem>
            <DropdownMenuItem onSelect={onEdit}><Pencil /> {t("devices.edit")}</DropdownMenuItem>
            <DropdownMenuItem onSelect={onRemove} className="text-red-600"><Trash2 /> {t("devices.remove")}</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        <DeviceStatusBadge status={d.status} />
        {d.is_demo_added && <Badge variant="info">{t("devices.addedInDemo")}</Badge>}
        <Badge variant="muted">fw {d.firmware}</Badge>
      </div>
      <p className="mt-2 flex items-center gap-1 text-xs text-muted-foreground"><MapPin className="size-3" />{d.location_name}, {d.area}</p>
      <div className="mt-3 grid grid-cols-2 gap-3 text-xs">
        <div>
          <span className="flex items-center gap-1 text-muted-foreground">{d.battery < 20 ? <BatteryLow className="size-3.5 text-red-500" /> : <Battery className="size-3.5" />} {t("devices.battery", { n: d.battery })}</span>
          <Progress value={d.battery} className="mt-1 h-1.5" indicatorClassName={batteryColor(d.battery)} />
        </div>
        <div>
          <span className="flex items-center gap-1 text-muted-foreground"><Signal className="size-3.5" /> {t("devices.signal", { n: d.signal })}</span>
          <Progress value={d.signal} className="mt-1 h-1.5" indicatorClassName="bg-blue-500" />
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-1">
        {d.sensors.map((s) => {
          const Icon = sensorIcon(s);
          return <Tooltip key={s} content={isBn ? tx(`sensors.${s}`, titleCase(s)) : titleCase(s)}><span className="flex size-6 items-center justify-center rounded bg-muted text-muted-foreground"><Icon className="size-3.5" /></span></Tooltip>;
        })}
      </div>
      <div className="mt-auto flex items-center justify-between border-t pt-3 text-xs text-muted-foreground" style={{ marginTop: 12 }}>
        <span className="flex items-center gap-1">{d.camera_status === "active" ? <Camera className="size-3.5 text-emerald-600" /> : <CameraOff className="size-3.5" />} {t("devices.camera", { status: tx(`camera.${d.camera_status}`, titleCase(d.camera_status)) })}</span>
        <span>{t("devices.seen", { ago: timeAgo(d.last_seen, locale) })}</span>
      </div>
    </Card>
  );
}

export default function DevicesPage() {
  const { t, num } = useTranslation();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");
  const [area, setArea] = useState("all");
  const [type, setType] = useState("all");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Device | null>(null);
  const [removing, setRemoving] = useState<Device | null>(null);
  const { data: meta } = useLocations();
  const { data, isLoading, error, refetch } = useDevices({ q, status, area, type });

  return (
    <>
      <PageHeader
        title={t("devices.title")}
        description={t("devices.desc")}
        actions={<Button onClick={() => { setEditing(null); setFormOpen(true); }}><Plus /> {t("devices.add")}</Button>}
      />
      {data && (
        <div className="mb-5 grid grid-cols-3 gap-2 sm:gap-3">
          {([["online", "text-emerald-600"], ["maintenance", "text-amber-600"], ["offline", "text-red-600"]] as const).map(([k, cls]) => (
            <button key={k} onClick={() => setStatus(status === k ? "all" : k)} aria-pressed={status === k} className={`min-w-0 cursor-pointer rounded-lg border bg-card p-2.5 text-left hover:bg-muted/50 sm:p-3 ${status === k ? "ring-2 ring-primary/30" : ""}`}>
              <p className="text-[11px] text-muted-foreground sm:text-xs">{t(`deviceStatus.${k}`)}</p>
              <p className={`text-fluid-stat font-semibold tabular-nums ${cls}`}>{num(data[k])}</p>
            </button>
          ))}
        </div>
      )}
      <Card className="mb-5 p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 size-4 text-muted-foreground" />
            <Input className="pl-9" placeholder={t("devices.search")} aria-label={t("devices.search")} type="search" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <Select ariaLabel={t("ui.status")} value={status} onValueChange={setStatus} options={[{ value: "all", label: t("ui.allStatuses") }, ...(["online", "maintenance", "offline"] as const).map((v) => ({ value: v, label: t(`deviceStatus.${v}`) }))]} />
          <Select ariaLabel={t("ui.type")} value={type} onValueChange={setType} options={[{ value: "all", label: t("devices.allTypes") }, ...(["water_sentinel", "vision_node", "hybrid_station"] as const).map((v) => ({ value: v, label: t(`deviceType.${v}`) }))]} />
          <Select ariaLabel={t("ui.area")} value={area} onValueChange={setArea} options={[{ value: "all", label: t("ui.allAreas") }, ...(meta?.areas ?? []).map((a) => ({ value: a, label: a }))]} />
        </div>
      </Card>
      {error ? <ErrorState error={error} onRetry={refetch} /> : isLoading || !data ? <GridSkeleton className="h-64" /> : data.items.length === 0 ? (
        <EmptyState title={t("devices.emptyTitle")} description={t("devices.emptyDesc")} />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {data.items.map((d) => <DeviceCard key={d.id} d={d} onEdit={() => { setEditing(d); setFormOpen(true); }} onRemove={() => setRemoving(d)} />)}
        </div>
      )}
      <DeviceFormDialog open={formOpen} onOpenChange={setFormOpen} device={editing} />
      <ConfirmRemoveDialog device={removing} onOpenChange={(o) => !o && setRemoving(null)} />
    </>
  );
}
