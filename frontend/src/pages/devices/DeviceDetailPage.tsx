import { ArrowLeft, Battery, Camera, Clock, Cpu, MapPin, Pencil, Signal, Target, Trash2, Wifi } from "lucide-react";
import { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { tooltipStyle } from "@/components/shared/HistoryChart";
import { ReadingCard } from "@/components/shared/sensors";
import { DeviceStatusBadge, EmptyState, ErrorState, KeyValue, LoadingState, PageHeader, StatCard } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/primitives";
import { useDevice, useSensors } from "@/hooks/queries";
import { formatDate, formatDateTime, formatTime, timeAgo } from "@/lib/format";
import { titleCase } from "@/lib/utils";
import { ConfirmRemoveDialog, DeviceFormDialog } from "./DeviceForm";

export default function DeviceDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: d, isLoading, error, refetch } = useDevice(id);
  const { data: catalog } = useSensors();
  const [editOpen, setEditOpen] = useState(false);
  const [removeOpen, setRemoveOpen] = useState(false);
  const defs = useMemo(() => Object.fromEntries((catalog ?? []).map((c) => [c.key, c])), [catalog]);

  if (error) return <><Back /><ErrorState error={error} onRetry={refetch} title="Device not found" /></>;
  if (isLoading || !d) return <><Back /><LoadingState label="Loading device…" /></>;

  const conn = d.connectivity.map((c) => ({ ...c, label: formatTime(c.timestamp), up: c.online ? 1 : 0 }));

  return (
    <>
      <Back />
      <PageHeader
        title={d.name}
        description={`${d.id} · ${d.type_label} · ${d.location_name}, ${d.area}`}
        actions={<><Button variant="outline" onClick={() => setEditOpen(true)}><Pencil /> Edit</Button><Button variant="outline" className="text-red-600" onClick={() => setRemoveOpen(true)}><Trash2 /> Remove</Button></>}
      />
      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Connection" value={titleCase(d.status)} icon={<Wifi />} tone={d.status === "online" ? "green" : d.status === "offline" ? "red" : "amber"} explanation={`Last communication ${timeAgo(d.last_seen)}`} />
          <StatCard label="Battery" value={d.battery} unit="%" icon={<Battery />} tone={d.battery < 20 ? "red" : d.battery < 50 ? "amber" : "green"} explanation={d.battery < 20 ? "Replace or recharge soon." : "Solar-assisted battery pack (simulated)."} />
          <StatCard label="Signal strength" value={d.signal} unit="%" icon={<Signal />} tone="blue" explanation="Wi-Fi / cellular link quality." />
          <StatCard label="Uptime (24 h)" value={d.uptime_pct} unit="%" icon={<Clock />} tone="slate" explanation="Share of hours with at least one heartbeat." />
        </div>

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2"><Cpu className="size-4" /> Device information</CardTitle></CardHeader>
            <CardContent className="divide-y">
              <KeyValue label="Device ID" value={d.id} />
              <KeyValue label="Status" value={<DeviceStatusBadge status={d.status} />} />
              <KeyValue label="Type" value={d.type_label} />
              <KeyValue label="Location" value={<span className="inline-flex items-center gap-1"><MapPin className="size-3.5" />{d.location_name}</span>} />
              <KeyValue label="Coordinates (demo)" value={`${d.lat.toFixed(4)}, ${d.lng.toFixed(4)}`} />
              <KeyValue label="Camera" value={<span className="inline-flex items-center gap-1"><Camera className="size-3.5" />{titleCase(d.camera_status)}</span>} />
              <KeyValue label="Firmware" value={`v${d.firmware} (placeholder)`} />
              <KeyValue label="Installed" value={formatDate(d.installed_at)} />
              <KeyValue label="Last communication" value={formatDateTime(d.last_seen)} />
              <KeyValue label="Linked breeding sites" value={d.linked_sites.length ? d.linked_sites.map((s) => <Link key={s} to={`/breeding-sites?site=${s}`} className="touch-hit ml-1 text-primary hover:underline">{s}</Link>) : "—"} />
            </CardContent>
          </Card>
          <Card className="xl:col-span-2">
            <CardHeader><CardTitle>Connectivity history (24 h)</CardTitle><CardDescription>Hourly heartbeat and signal strength</CardDescription></CardHeader>
            <CardContent className="space-y-4">
              <div className="h-44">
                <ResponsiveContainer>
                  <AreaChart data={conn} margin={{ left: -20, right: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                    <XAxis dataKey="label" fontSize={10} stroke="var(--muted-foreground)" interval={2} />
                    <YAxis domain={[0, 100]} fontSize={10} stroke="var(--muted-foreground)" />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Area type="stepAfter" dataKey="signal" name="Signal %" stroke="#2563eb" fill="#2563eb" fillOpacity={0.15} />
                    <Area type="monotone" dataKey="battery" name="Battery %" stroke="#10b981" fill="#10b981" fillOpacity={0.08} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
              <div className="h-14">
                <ResponsiveContainer>
                  <BarChart data={conn} margin={{ left: 0, right: 0 }}>
                    <XAxis dataKey="label" hide />
                    <Tooltip contentStyle={tooltipStyle} formatter={(v) => (v ? "Online" : "Offline")} />
                    <Bar dataKey={() => 1} name="Connection">
                      {conn.map((c) => <Cell key={c.timestamp} fill={c.online ? "#10b981" : "#dc2626"} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <p className="text-xs text-muted-foreground">Green = heartbeat received, red = no data during the hour.</p>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader><CardTitle>Environmental sensor readings</CardTitle><CardDescription>Installed sensors and their current simulated values</CardDescription></CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {d.readings.map((r) => <ReadingCard key={r.key} reading={r} def={defs[r.key]} />)}
            </div>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
          <Card>
            <CardHeader><CardTitle>Site context</CardTitle></CardHeader>
            <CardContent className="divide-y">
              {Object.entries(d.site_context).map(([k, v]) => <KeyValue key={k} label={titleCase(k)} value={typeof v === "boolean" ? (v ? "Yes" : "No") : titleCase(String(v ?? "—"))} />)}
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Device activity</CardTitle></CardHeader>
            <CardContent>
              {d.activity.length === 0 ? <EmptyState title="No recent activity" /> : (
                <ol className="relative space-y-3 border-l pl-4">
                  {d.activity.map((a) => (
                    <li key={a.id} className="text-sm">
                      <span className={`absolute -left-[5px] mt-1.5 size-2.5 rounded-full ${a.severity === "high" ? "bg-red-500" : a.severity === "moderate" ? "bg-amber-500" : "bg-primary"}`} />
                      <p className="font-medium">{a.title} <span className="text-xs font-normal text-muted-foreground">· {formatDateTime(a.timestamp)}</span></p>
                      <p className="text-muted-foreground">{a.description}</p>
                      {a.kind === "detection" && a.ref_id && <Link to={`/breeding-sites?site=${a.ref_id}`} className="touch-hit inline-flex items-center gap-1 text-xs text-primary hover:underline"><Target className="size-3" /> {a.ref_id}</Link>}
                    </li>
                  ))}
                </ol>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
      <DeviceFormDialog open={editOpen} onOpenChange={setEditOpen} device={d} />
      <ConfirmRemoveDialog device={removeOpen ? d : null} onOpenChange={setRemoveOpen} onRemoved={() => navigate("/devices")} />
    </>
  );
}

function Back() {
  return (
    <Button variant="ghost" size="sm" className="mb-3 -ml-2" asChild>
      <Link to="/devices"><ArrowLeft /> All devices</Link>
    </Button>
  );
}
