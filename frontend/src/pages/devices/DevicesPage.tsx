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
import { titleCase } from "@/lib/utils";
import type { Device } from "@/types";
import { ConfirmRemoveDialog, DeviceFormDialog } from "./DeviceForm";

export function batteryColor(b: number) {
  return b < 20 ? "bg-red-500" : b < 50 ? "bg-amber-500" : "bg-emerald-500";
}

function DeviceCard({ d, onEdit, onRemove }: { d: Device; onEdit: () => void; onRemove: () => void }) {
  const navigate = useNavigate();
  return (
    <Card className="flex flex-col p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <Link to={`/devices/${d.id}`} className="touch-hit block font-medium [overflow-wrap:anywhere] hover:text-primary">{d.name}</Link>
          <p className="text-xs text-muted-foreground">{d.id} · {d.type_label.split(" (")[0]}</p>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild><Button variant="ghost" size="icon-sm" aria-label={`Actions for ${d.id}`}><MoreVertical /></Button></DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuItem onSelect={() => navigate(`/devices/${d.id}`)}><Eye /> View details</DropdownMenuItem>
            <DropdownMenuItem onSelect={onEdit}><Pencil /> Edit device</DropdownMenuItem>
            <DropdownMenuItem onSelect={onRemove} className="text-red-600"><Trash2 /> Remove device</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        <DeviceStatusBadge status={d.status} />
        {d.is_demo_added && <Badge variant="info">Added in demo</Badge>}
        <Badge variant="muted">fw {d.firmware}</Badge>
      </div>
      <p className="mt-2 flex items-center gap-1 text-xs text-muted-foreground"><MapPin className="size-3" />{d.location_name}, {d.area}</p>
      <div className="mt-3 grid grid-cols-2 gap-3 text-xs">
        <div>
          <span className="flex items-center gap-1 text-muted-foreground">{d.battery < 20 ? <BatteryLow className="size-3.5 text-red-500" /> : <Battery className="size-3.5" />} Battery {d.battery}%</span>
          <Progress value={d.battery} className="mt-1 h-1.5" indicatorClassName={batteryColor(d.battery)} />
        </div>
        <div>
          <span className="flex items-center gap-1 text-muted-foreground"><Signal className="size-3.5" /> Signal {d.signal}%</span>
          <Progress value={d.signal} className="mt-1 h-1.5" indicatorClassName="bg-blue-500" />
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-1">
        {d.sensors.map((s) => {
          const Icon = sensorIcon(s);
          return <Tooltip key={s} content={titleCase(s)}><span className="flex size-6 items-center justify-center rounded bg-muted text-muted-foreground"><Icon className="size-3.5" /></span></Tooltip>;
        })}
      </div>
      <div className="mt-auto flex items-center justify-between border-t pt-3 text-xs text-muted-foreground" style={{ marginTop: 12 }}>
        <span className="flex items-center gap-1">{d.camera_status === "active" ? <Camera className="size-3.5 text-emerald-600" /> : <CameraOff className="size-3.5" />} Camera: {titleCase(d.camera_status)}</span>
        <span>Seen {timeAgo(d.last_seen)}</span>
      </div>
    </Card>
  );
}

export default function DevicesPage() {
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
        title="Device Management"
        description="IoT monitoring devices (ESP32 / ESP32-CAM). Device communication is simulated — real MQTT/HTTP ingestion will be connected later."
        actions={<Button onClick={() => { setEditing(null); setFormOpen(true); }}><Plus /> Add demo device</Button>}
      />
      {data && (
        <div className="mb-5 grid grid-cols-3 gap-2 sm:gap-3">
          {([["online", "Online", "text-emerald-600"], ["maintenance", "Maintenance", "text-amber-600"], ["offline", "Offline", "text-red-600"]] as const).map(([k, label, cls]) => (
            <button key={k} onClick={() => setStatus(status === k ? "all" : k)} className={`min-w-0 cursor-pointer rounded-lg border bg-card p-2.5 text-left hover:bg-muted/50 sm:p-3 ${status === k ? "ring-2 ring-primary/30" : ""}`}>
              <p className="text-[11px] text-muted-foreground sm:text-xs">{label}</p>
              <p className={`text-fluid-stat font-semibold tabular-nums ${cls}`}>{data[k]}</p>
            </button>
          ))}
        </div>
      )}
      <Card className="mb-5 p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 size-4 text-muted-foreground" />
            <Input className="pl-9" placeholder="Search device ID, name…" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <Select ariaLabel="Status" value={status} onValueChange={setStatus} options={[{ value: "all", label: "All statuses" }, { value: "online", label: "Online" }, { value: "maintenance", label: "Maintenance" }, { value: "offline", label: "Offline" }]} />
          <Select ariaLabel="Type" value={type} onValueChange={setType} options={[{ value: "all", label: "All device types" }, { value: "water_sentinel", label: "Water Sentinel" }, { value: "vision_node", label: "Vision Node" }, { value: "hybrid_station", label: "Hybrid Station" }]} />
          <Select ariaLabel="Area" value={area} onValueChange={setArea} options={[{ value: "all", label: "All areas" }, ...(meta?.areas ?? []).map((a) => ({ value: a, label: a }))]} />
        </div>
      </Card>
      {error ? <ErrorState error={error} onRetry={refetch} /> : isLoading || !data ? <GridSkeleton className="h-64" /> : data.items.length === 0 ? (
        <EmptyState title="No devices found" description="Adjust the filters or add a demo device." />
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
