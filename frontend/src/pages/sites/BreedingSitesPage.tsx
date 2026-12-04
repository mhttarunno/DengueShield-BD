import { Brush, CheckCircle2, ClipboardCheck, Cpu, Flag, LayoutGrid, List, MapPin, Plus, Search } from "lucide-react";
import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { RiskBreakdown } from "@/components/shared/RiskBreakdown";
import { SiteImage } from "@/components/shared/illustrations";
import {
  EmptyState, ErrorState, GridSkeleton, KeyValue, LoadingState, PageHeader, RiskBadge, SiteStatusBadge,
} from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, Select } from "@/components/ui/overlays";
import { Badge, Card, Input } from "@/components/ui/primitives";
import { useLocations, useSite, useSiteCategories, useSiteMutations, useSites } from "@/hooks/queries";
import { formatDate, formatDateTime, timeAgo } from "@/lib/format";
import { RISK_COLORS, RISK_LABEL, RISK_ORDER } from "@/lib/status";
import { cn, titleCase } from "@/lib/utils";
import type { BreedingSite, SiteAction } from "@/types";
import { NoteForm, RegisterSiteDialog } from "./SiteForms";

const STATUSES = ["active", "under_inspection", "follow_up", "cleaned", "resolved"];
const ACTIONS: { key: SiteAction; label: string; icon: React.ReactNode; variant: "default" | "outline" }[] = [
  { key: "inspected", label: "Mark inspected", icon: <ClipboardCheck />, variant: "outline" },
  { key: "cleaned", label: "Mark cleaned", icon: <Brush />, variant: "outline" },
  { key: "resolved", label: "Mark resolved", icon: <CheckCircle2 />, variant: "default" },
  { key: "follow_up", label: "Flag follow-up", icon: <Flag />, variant: "outline" },
];

function SiteDetail({ id, onClose }: { id: string | null; onClose: () => void }) {
  const { data, isLoading, error } = useSite(id);
  const { action } = useSiteMutations();
  return (
    <Dialog open={!!id} onOpenChange={(o) => !o && onClose()}>
      <DialogContent side="right" className="overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{data ? `${data.id} · ${data.name}` : "Breeding site"}</DialogTitle>
          <DialogDescription>{data ? `${data.location_name}, ${data.area}` : "Loading details…"}</DialogDescription>
        </DialogHeader>
        <div className="space-y-6 p-5">
          {error ? <ErrorState error={error} /> : isLoading || !data ? <LoadingState /> : (
            <>
              <SiteImage category={data.category} className="aspect-[16/8]" label={`${data.category_label} · source image placeholder`} />
              <div className="flex flex-wrap gap-2">
                <SiteStatusBadge status={data.status} />
                <RiskBadge level={data.risk.level} score={data.risk.score} />
                {data.larvae_detected ? <Badge variant="danger">Larvae · {data.larva_count}</Badge> : <Badge variant="success">No larvae</Badge>}
                {data.species_name && <Badge variant="outline"><i>{data.species_name}</i></Badge>}
              </div>
              <div>
                <p className="mb-2 text-sm font-semibold">Management actions</p>
                <div className="grid grid-cols-2 gap-2">
                  {ACTIONS.map((a) => (
                    <Button key={a.key} variant={a.variant} size="sm" disabled={action.isPending} onClick={() => action.mutate({ id: data.id, action: a.key })}>
                      {a.icon} {a.label}
                    </Button>
                  ))}
                </div>
              </div>
              <div className="grid gap-x-6 sm:grid-cols-2">
                <div className="divide-y">
                  <KeyValue label="Source type" value={data.category_label} />
                  <KeyValue label="First detected" value={formatDate(data.first_detected)} />
                  <KeyValue label="Last inspected" value={`${formatDate(data.last_inspected)} (${timeAgo(data.last_inspected)})`} />
                  <KeyValue label="Monitoring device" value={data.device_id ? <Link className="text-primary hover:underline" to={`/devices/${data.device_id}`}>{data.device_id}</Link> : "Manual inspection"} />
                </div>
                <div className="divide-y">
                  <KeyValue label="Standing water" value={`${data.conditions.stagnation_days} days`} />
                  <KeyValue label="Water depth" value={`${data.conditions.water_depth_cm} cm`} />
                  <KeyValue label="Air temp / humidity" value={`${data.conditions.air_temp_c} °C · ${data.conditions.humidity_pct}%`} />
                  <KeyValue label="Setting" value={[data.conditions.indoor ? "Indoor" : "Outdoor", data.conditions.covered ? "covered" : "uncovered", data.conditions.shaded ? "shaded" : "sunny"].join(", ")} />
                </div>
              </div>
              <div className="rounded-lg bg-muted/60 p-3 text-sm"><b>Water quality:</b> <span className="text-muted-foreground">{data.water_quality_summary}</span></div>
              <div>
                <p className="mb-2 text-sm font-semibold">Why this risk level?</p>
                <RiskBreakdown risk={data.risk} />
              </div>
              <NoteForm siteId={data.id} />
              <div>
                <p className="mb-2 text-sm font-semibold">Inspection history</p>
                <ol className="relative space-y-3 border-l pl-4">
                  {data.history.map((h, i) => (
                    <li key={i} className="text-sm">
                      <span className="absolute -left-[5px] mt-1.5 size-2.5 rounded-full bg-primary" />
                      <p className="font-medium">{titleCase(h.action)} <span className="text-xs font-normal text-muted-foreground">· {formatDateTime(h.timestamp)} · {h.by}</span></p>
                      {h.note && <p className="text-muted-foreground">{h.note}</p>}
                    </li>
                  ))}
                </ol>
              </div>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function SiteCard({ s, onOpen }: { s: BreedingSite; onOpen: () => void }) {
  return (
    <Card className="cursor-pointer overflow-hidden transition-shadow hover:shadow-md" onClick={onOpen} role="button" tabIndex={0} onKeyDown={(e) => e.key === "Enter" && onOpen()}>
      <div className="relative">
        <SiteImage category={s.category} className="aspect-[16/8] rounded-none" label={s.category_label} />
        <div className="absolute right-2 top-2"><RiskBadge level={s.risk.level} score={s.risk.score} /></div>
      </div>
      <div className="space-y-2 p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate font-medium">{s.name}</p>
            <p className="flex items-center gap-1 text-xs text-muted-foreground"><MapPin className="size-3" />{s.location_name}</p>
          </div>
          <SiteStatusBadge status={s.status} />
        </div>
        <div className="flex flex-wrap gap-1.5 text-xs">
          <Badge variant="muted">{s.id}</Badge>
          {s.larvae_detected ? <Badge variant="danger">Larvae {s.larva_count}</Badge> : <Badge variant="success">No larvae</Badge>}
          {s.species_name && <Badge variant="outline"><i>{s.species_name}</i></Badge>}
          {s.device_id && <Badge variant="info"><Cpu /> {s.device_id}</Badge>}
        </div>
        <p className="text-xs text-muted-foreground">Inspected {timeAgo(s.last_inspected)} · standing {s.conditions.stagnation_days} d</p>
      </div>
    </Card>
  );
}

export default function BreedingSitesPage() {
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");
  const [category, setCategory] = useState("all");
  const [area, setArea] = useState("all");
  const [view, setView] = useState<"grid" | "table">("grid");
  const [registerOpen, setRegisterOpen] = useState(false);
  const risk = params.get("risk") ?? "all";
  const openId = params.get("site");
  const setParam = (k: string, v: string | null) => {
    const next = new URLSearchParams(params);
    if (v && v !== "all") next.set(k, v); else next.delete(k);
    setParams(next, { replace: true });
  };

  const { data: meta } = useLocations();
  const { data: cats } = useSiteCategories();
  const { data, isLoading, error, refetch } = useSites({ q, status, category, area, risk });

  return (
    <>
      <PageHeader
        title="Breeding Site Management"
        description="Identified and suspected mosquito breeding sites. Open a site to see why it was scored, record inspections and update its status."
        actions={<Button onClick={() => setRegisterOpen(true)}><Plus /> Register site</Button>}
      />

      {data && (
        <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-4">
          {RISK_ORDER.map((k) => (
            <button key={k} onClick={() => setParam("risk", risk === k ? null : k)}
              className={cn("flex cursor-pointer items-center justify-between rounded-lg border bg-card p-3 text-left transition-colors hover:bg-muted/50", risk === k && "ring-2 ring-primary/30")}>
              <span className="flex items-center gap-2 text-sm"><span className="size-3 rounded-full" style={{ background: RISK_COLORS[k] }} />{RISK_LABEL[k]} risk</span>
              <span className="text-lg font-semibold">{data.by_risk[k] ?? 0}</span>
            </button>
          ))}
        </div>
      )}

      <Card className="mb-5 p-4">
        <div className="grid gap-3 md:grid-cols-[1.5fr_1fr_1fr_1fr_1fr_auto]">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 size-4 text-muted-foreground" />
            <Input className="pl-9" placeholder="Search ID, name, location…" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <Select ariaLabel="Status" value={status} onValueChange={setStatus} options={[{ value: "all", label: "All statuses" }, ...STATUSES.map((s) => ({ value: s, label: titleCase(s) }))]} />
          <Select ariaLabel="Category" value={category} onValueChange={setCategory} options={[{ value: "all", label: "All source types" }, ...(cats ?? []).map((c) => ({ value: c.key, label: c.label }))]} />
          <Select ariaLabel="Risk" value={risk} onValueChange={(v) => setParam("risk", v)} options={[{ value: "all", label: "All risk levels" }, ...RISK_ORDER.map((r) => ({ value: r, label: RISK_LABEL[r] }))]} />
          <Select ariaLabel="Area" value={area} onValueChange={setArea} options={[{ value: "all", label: "All areas" }, ...(meta?.areas ?? []).map((a) => ({ value: a, label: a }))]} />
          <div className="flex gap-1">
            <Button variant={view === "grid" ? "secondary" : "ghost"} size="icon" aria-label="Grid view" onClick={() => setView("grid")}><LayoutGrid /></Button>
            <Button variant={view === "table" ? "secondary" : "ghost"} size="icon" aria-label="Table view" onClick={() => setView("table")}><List /></Button>
          </div>
        </div>
      </Card>

      {error ? <ErrorState error={error} onRetry={refetch} /> : isLoading || !data ? <GridSkeleton className="h-64" /> : data.items.length === 0 ? (
        <EmptyState title="No breeding sites match" description="Adjust the filters or register a new site." action={<Button size="sm" onClick={() => setRegisterOpen(true)}><Plus /> Register site</Button>} />
      ) : view === "grid" ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {data.items.map((s) => <SiteCard key={s.id} s={s} onOpen={() => setParam("site", s.id)} />)}
        </div>
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-sm">
            <thead className="bg-muted/50 text-left text-xs text-muted-foreground">
              <tr><th className="px-4 py-2.5">Site</th><th>Location</th><th>Type</th><th>Larvae</th><th>Species</th><th>Status</th><th>Risk</th><th>Last inspected</th></tr>
            </thead>
            <tbody>
              {data.items.map((s) => (
                <tr key={s.id} className="cursor-pointer border-t hover:bg-muted/40" onClick={() => setParam("site", s.id)}>
                  <td className="px-4 py-2.5"><p className="font-medium">{s.name}</p><p className="text-xs text-muted-foreground">{s.id}</p></td>
                  <td>{s.location_name}<p className="text-xs text-muted-foreground">{s.area}</p></td>
                  <td>{s.category_label}</td>
                  <td>{s.larvae_detected ? <Badge variant="danger">{s.larva_count}</Badge> : <Badge variant="muted">None</Badge>}</td>
                  <td className="italic">{s.species_name ?? "—"}</td>
                  <td><SiteStatusBadge status={s.status} /></td>
                  <td><RiskBadge level={s.risk.level} score={s.risk.score} /></td>
                  <td className="text-xs">{formatDate(s.last_inspected)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      <SiteDetail id={openId} onClose={() => setParam("site", null)} />
      <RegisterSiteDialog open={registerOpen} onOpenChange={setRegisterOpen} onCreated={(id) => setParam("site", id)} />
    </>
  );
}
