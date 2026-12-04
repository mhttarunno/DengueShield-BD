import { Bell, BellRing, CheckCheck, Cpu, Mail, MailOpen, MapPin, Search, Target } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { EmptyState, ErrorState, LoadingState, PageHeader, SeverityBadge } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Select, Tabs, TabsList, TabsTrigger } from "@/components/ui/overlays";
import { Badge, Card, Input } from "@/components/ui/primitives";
import { useAlertMutations, useAlerts, useLocations } from "@/hooks/queries";
import { formatDateTime, timeAgo } from "@/lib/format";
import { cn, titleCase } from "@/lib/utils";

const SEVERITIES = ["critical", "high", "moderate", "low", "info"];
const TYPES = ["larvae_detected", "breeding_site", "high_risk_conditions", "critical_reading", "device_disconnected", "abnormal_water", "new_species", "follow_up"];
const STRIPE: Record<string, string> = { critical: "bg-red-600", high: "bg-orange-500", moderate: "bg-amber-400", low: "bg-emerald-500", info: "bg-blue-500" };

export default function AlertsPage() {
  const [params] = useSearchParams();
  const focus = params.get("focus");
  const [tab, setTab] = useState("all");
  const [severity, setSeverity] = useState("all");
  const [type, setType] = useState("all");
  const [area, setArea] = useState("all");
  const [q, setQ] = useState("");
  const { data: meta } = useLocations();
  const { data, isLoading, error, refetch } = useAlerts({ severity, type, area, q, read: tab === "all" ? undefined : tab === "read", limit: 200 });
  const { mark, markAll } = useAlertMutations();

  useEffect(() => {
    if (focus && data) document.getElementById(`alert-${focus}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [focus, data]);

  return (
    <>
      <PageHeader
        title="Alerts & Notifications"
        description="Simulated alerts raised from detections, sensor readings and device status. New alerts are generated periodically to demonstrate live notifications."
        actions={<Button variant="outline" onClick={() => markAll.mutate()} disabled={!data?.unread || markAll.isPending}><CheckCheck /> Mark all as read</Button>}
      />

      <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Card className="flex items-center gap-3 p-3">
          <span className="flex size-9 items-center justify-center rounded-lg bg-red-50 text-red-600 dark:bg-red-950"><BellRing className="size-4" /></span>
          <div><p className="text-xs text-muted-foreground">Unread</p><p className="text-lg font-semibold">{data?.unread ?? "–"}</p></div>
        </Card>
        {SEVERITIES.map((s) => (
          <button key={s} onClick={() => setSeverity(severity === s ? "all" : s)}
            className={cn("flex cursor-pointer items-center gap-3 rounded-lg border bg-card p-3 text-left hover:bg-muted/50", severity === s && "ring-2 ring-primary/30")}>
            <span className={cn("h-9 w-1.5 rounded-full", STRIPE[s])} />
            <div><p className="text-xs capitalize text-muted-foreground">{s} (unread)</p><p className="text-lg font-semibold">{data?.by_severity[s] ?? 0}</p></div>
          </button>
        ))}
      </div>

      <Card className="mb-5 space-y-3 p-4">
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList>
            <TabsTrigger value="all">All</TabsTrigger>
            <TabsTrigger value="unread">Unread</TabsTrigger>
            <TabsTrigger value="read">Read</TabsTrigger>
          </TabsList>
        </Tabs>
        <div className="grid gap-3 md:grid-cols-4">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 size-4 text-muted-foreground" />
            <Input className="pl-9" placeholder="Search alerts…" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <Select ariaLabel="Severity" value={severity} onValueChange={setSeverity} options={[{ value: "all", label: "All severities" }, ...SEVERITIES.map((s) => ({ value: s, label: titleCase(s) }))]} />
          <Select ariaLabel="Type" value={type} onValueChange={setType} options={[{ value: "all", label: "All alert types" }, ...TYPES.map((t) => ({ value: t, label: titleCase(t) }))]} />
          <Select ariaLabel="Area" value={area} onValueChange={setArea} options={[{ value: "all", label: "All areas" }, ...(meta?.areas ?? []).map((a) => ({ value: a, label: a }))]} />
        </div>
      </Card>

      {error ? <ErrorState error={error} onRetry={refetch} /> : isLoading || !data ? <LoadingState /> : data.items.length === 0 ? (
        <EmptyState icon={<Bell className="size-6" />} title="No alerts match these filters" description="Everything looks quiet for the selected criteria." />
      ) : (
        <div className="space-y-2.5">
          <AnimatePresence initial={false}>
            {data.items.map((a) => (
              <motion.div key={a.id} id={`alert-${a.id}`} layout initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                <Card className={cn("relative overflow-hidden", !a.read && "bg-accent/30", focus === a.id && "ring-2 ring-primary")}>
                  <span className={cn("absolute inset-y-0 left-0 w-1.5", STRIPE[a.severity])} />
                  <div className="flex flex-col gap-3 p-4 pl-6 md:flex-row md:items-start">
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        {!a.read && <span className="size-2 rounded-full bg-primary" aria-label="Unread" />}
                        <p className={cn("font-medium", !a.read && "font-semibold")}>{a.title}</p>
                        <SeverityBadge severity={a.severity} />
                        <Badge variant="muted">{titleCase(a.type)}</Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">{a.description}</p>
                      <p className="text-sm"><b>Recommended action:</b> {a.recommended_action}</p>
                      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1"><MapPin className="size-3" />{a.location_name}, {a.area}</span>
                        {a.device_id && <Link to={`/devices/${a.device_id}`} className="flex items-center gap-1 text-primary hover:underline"><Cpu className="size-3" />{a.device_id}</Link>}
                        {a.site_id && <Link to={`/breeding-sites?site=${a.site_id}`} className="flex items-center gap-1 text-primary hover:underline"><Target className="size-3" />{a.site_id}</Link>}
                        <span title={formatDateTime(a.created_at)}>{formatDateTime(a.created_at)} · {timeAgo(a.created_at)}</span>
                        <span>{a.id}</span>
                      </div>
                    </div>
                    <Button variant="ghost" size="sm" className="shrink-0" disabled={mark.isPending} onClick={() => mark.mutate({ id: a.id, read: !a.read })}>
                      {a.read ? <><Mail /> Mark unread</> : <><MailOpen /> Mark read</>}
                    </Button>
                  </div>
                </Card>
              </motion.div>
            ))}
          </AnimatePresence>
          {data.total > data.items.length && <p className="text-center text-xs text-muted-foreground">Showing {data.items.length} of {data.total}</p>}
        </div>
      )}
    </>
  );
}
