import { Bug, Camera, Container, Eye, ImageUp, Microscope, ScanSearch, ShieldAlert } from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { SpeciesCard } from "@/components/detection/SpeciesCard";
import { SiteImage } from "@/components/shared/illustrations";
import { tooltipStyle } from "@/components/shared/HistoryChart";
import { EmptyState, ErrorState, GridSkeleton, KeyValue, Notice, PageHeader, RiskBadge, StatCard } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, Select, Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/overlays";
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/primitives";
import { useDetections, useLocations, useSpecies } from "@/hooks/queries";
import { formatDateTime } from "@/lib/format";
import { CHART } from "@/lib/status";
import { titleCase } from "@/lib/utils";
import type { DetectionRecord } from "@/types";

const CONTAINER_INFO: Record<string, string> = {
  "Flower Pot": "Empty saucers weekly or fill them with sand.", Bucket: "Empty, scrub and store upside down.",
  Tire: "Remove, drill drainage holes, or store under cover.", Drain: "Clear blockages so water keeps flowing.",
  "Water Tank": "Fit a tight lid or mesh cover; clean monthly.", "Plastic Container": "Discard or recycle; never leave uncovered outdoors.",
  "Coconut Shell": "Split, bury or dispose of in a covered bin.", Bottle: "Cap, crush or discard in a covered bin.",
  Puddle: "Fill with soil or improve drainage.", "Open Water Storage": "Cover tightly and scrub the walls weekly.",
  "Construction Site": "Drain curing tanks and pits; cover materials.", Other: "Empty or cover any object that holds water.",
};
const CATEGORY_KEY: Record<string, string> = {
  "Flower Pot": "flower_pot", Bucket: "bucket", Tire: "tire", Drain: "drain", "Water Tank": "water_tank", "Plastic Container": "plastic_container",
  "Coconut Shell": "coconut_shell", Bottle: "bottle", Puddle: "puddle", "Open Water Storage": "open_water_storage", "Construction Site": "construction_site", Other: "other",
};

function DetectionDialog({ record, onClose }: { record: DetectionRecord | null; onClose: () => void }) {
  return (
    <Dialog open={!!record} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-2xl">
        {record && (
          <>
            <DialogHeader>
              <DialogTitle>Detection {record.id}</DialogTitle>
              <DialogDescription>{formatDateTime(record.timestamp)} · {record.location_name}, {record.area}</DialogDescription>
            </DialogHeader>
            <div className="grid grid-cols-1 gap-5 overflow-y-auto p-5 sm:grid-cols-2">
              <div>
                <div className="relative">
                  <SiteImage category={CATEGORY_KEY[record.container ?? "Other"] ?? "other"} className="aspect-[4/3]" label="Image placeholder" />
                  {record.larvae_detected && Array.from({ length: Math.min(5, record.larva_count) }).map((_, i) => (
                    <span key={i} className="absolute rounded-sm border-2 border-amber-400" style={{ left: `${15 + ((i * 17) % 60)}%`, top: `${20 + ((i * 23) % 50)}%`, width: "10%", height: "8%" }} />
                  ))}
                </div>
                <p className="mt-2 text-xs text-muted-foreground">Annotated image placeholder. Real camera frames and model bounding boxes will appear here after ESP32-CAM and model integration.</p>
              </div>
              <div className="divide-y">
                <KeyValue label="Source" value={titleCase(record.source)} />
                <KeyValue label="Detection type" value={titleCase(record.detection_type)} />
                <KeyValue label="Larvae" value={record.larvae_detected ? <Badge variant="danger">Detected · {record.larva_count}</Badge> : <Badge variant="success">Not detected</Badge>} />
                <KeyValue label="Species" value={record.species_name ? <i>{record.species_name}</i> : "—"} />
                <KeyValue label="Container" value={record.container ?? "—"} />
                <KeyValue label="Confidence" value={`${Math.round(record.confidence * 100)}% (simulated)`} />
                <KeyValue label="Risk" value={<RiskBadge level={record.risk_level} />} />
                <KeyValue label="Device" value={record.device_id ? <Link className="text-primary hover:underline" to={`/devices/${record.device_id}`}>{record.device_id}</Link> : "—"} />
                <KeyValue label="Breeding site" value={record.site_id ? <Link className="text-primary hover:underline" to={`/breeding-sites?site=${record.site_id}`}>{record.site_id}</Link> : "—"} />
              </div>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

export default function DetectionPage() {
  const [area, setArea] = useState("all");
  const [larvae, setLarvae] = useState("all");
  const [source, setSource] = useState("all");
  const [open, setOpen] = useState<DetectionRecord | null>(null);
  const since = useMemo(() => new Date(Date.now() - 30 * 86400000).toISOString(), []);
  const { data: meta } = useLocations();
  const { data, isLoading, error, refetch } = useDetections({ area, source, larvae: larvae === "all" ? undefined : larvae === "yes", start: since, limit: 1000 });
  const species = useSpecies();
  const items = data?.items ?? [];

  const speciesCounts = useMemo(() => {
    const m = new Map<string, number>();
    items.forEach((d) => d.species_name && m.set(d.species_name, (m.get(d.species_name) ?? 0) + 1));
    return [...m].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count);
  }, [items]);
  const containerCounts = useMemo(() => {
    const m = new Map<string, { total: number; positive: number }>();
    items.forEach((d) => {
      const k = d.container ?? "Other";
      const v = m.get(k) ?? { total: 0, positive: 0 };
      v.total++;
      if (d.larvae_detected) v.positive++;
      m.set(k, v);
    });
    return [...m].map(([name, v]) => ({ name, ...v })).sort((a, b) => b.positive - a.positive);
  }, [items]);

  const positives = items.filter((d) => d.larvae_detected);
  const aedes = items.filter((d) => d.species === "aedes_aegypti" || d.species === "aedes_albopictus");

  return (
    <>
      <PageHeader
        title="AI Mosquito & Larvae Detection"
        description="Detection results from device cameras, field inspections and user uploads over the last 30 days. Computer-vision outputs are simulated placeholders."
        actions={<Button asChild><Link to="/analyzer"><ImageUp /> Analyze new image</Link></Button>}
      />
      {error ? <ErrorState error={error} onRetry={refetch} /> : isLoading ? <GridSkeleton count={4} /> : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Detection records" value={items.length} icon={<ScanSearch />} explanation="Matching the current filters (30 days)." />
            <StatCard label="Larvae-positive" value={positives.length} icon={<Bug />} tone="amber" explanation={`${positives.reduce((a, d) => a + d.larva_count, 0)} larvae counted in total.`} />
            <StatCard label="Aedes identifications" value={aedes.length} icon={<ShieldAlert />} tone="red" explanation="Aedes aegypti and Aedes albopictus — the dengue vectors." />
            <StatCard label="Container types" value={containerCounts.length} icon={<Container />} tone="blue" explanation="Distinct breeding-source categories seen." />
          </div>

          <Card className="p-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <Select ariaLabel="Area" value={area} onValueChange={setArea} options={[{ value: "all", label: "All areas" }, ...(meta?.areas ?? []).map((a) => ({ value: a, label: a }))]} />
              <Select ariaLabel="Larvae" value={larvae} onValueChange={setLarvae} options={[{ value: "all", label: "Larvae: any" }, { value: "yes", label: "Larvae detected" }, { value: "no", label: "No larvae" }]} />
              <Select ariaLabel="Source" value={source} onValueChange={setSource} options={[{ value: "all", label: "All sources" }, { value: "device_camera", label: "Device camera" }, { value: "field_inspection", label: "Field inspection" }, { value: "user_upload", label: "User upload" }, { value: "citizen_report", label: "Citizen report" }]} />
            </div>
          </Card>

          <Tabs defaultValue="larvae">
            <TabsList>
              <TabsTrigger value="larvae"><Bug /> Larvae Detection</TabsTrigger>
              <TabsTrigger value="species"><Microscope /> Species Identification</TabsTrigger>
              <TabsTrigger value="containers"><Container /> Breeding Containers</TabsTrigger>
            </TabsList>

            <TabsContent value="larvae">
              <Card>
                <CardHeader><CardTitle>Detection results</CardTitle><CardDescription>Click a row to view the detection details and annotated-image placeholder.</CardDescription></CardHeader>
                <CardContent className="overflow-x-auto">
                  {items.length === 0 ? <EmptyState title="No detections match" /> : (
                    <table className="w-full min-w-[820px] text-sm">
                      <thead className="text-left text-xs text-muted-foreground">
                        <tr className="border-b"><th className="py-2">Time</th><th>Location</th><th>Source</th><th>Container</th><th>Larvae</th><th>Species</th><th>Confidence</th><th>Risk</th><th /></tr>
                      </thead>
                      <tbody>
                        {items.slice(0, 60).map((d) => (
                          <tr key={d.id} onClick={() => setOpen(d)} className="cursor-pointer border-b last:border-0 hover:bg-muted/50">
                            <td className="py-2.5 whitespace-nowrap">{formatDateTime(d.timestamp)}</td>
                            <td><p className="font-medium">{d.location_name}</p><p className="text-xs text-muted-foreground">{d.area}</p></td>
                            <td><span className="inline-flex items-center gap-1 text-xs">{d.source === "device_camera" && <Camera className="size-3.5" />}{titleCase(d.source)}</span></td>
                            <td>{d.container}</td>
                            <td>{d.larvae_detected ? <Badge variant="danger">{d.larva_count}</Badge> : <Badge variant="muted">None</Badge>}</td>
                            <td className="italic">{d.species_name ?? "—"}</td>
                            <td className="tabular-nums">{Math.round(d.confidence * 100)}%</td>
                            <td><RiskBadge level={d.risk_level} /></td>
                            <td><Eye className="size-4 text-muted-foreground" /></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                  {items.length > 60 && <p className="mt-3 text-xs text-muted-foreground">Showing 60 of {items.length}. See Reports & History for the full export.</p>}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="species" className="space-y-6">
              <Notice tone="blue">
                <b>Not every mosquito spreads dengue.</b> <i>Aedes aegypti</i> (primary) and <i>Aedes albopictus</i> (secondary) are the principal dengue vectors.
                <i> Culex</i> and <i>Anopheles</i> mosquitoes transmit other diseases but not dengue.
              </Notice>
              <Card>
                <CardHeader><CardTitle>Identified species (30 days)</CardTitle></CardHeader>
                <CardContent className="h-64">
                  {speciesCounts.length === 0 ? <EmptyState title="No species identified for these filters" /> : (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={speciesCounts} layout="vertical" margin={{ left: 40 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" horizontal={false} />
                        <XAxis type="number" allowDecimals={false} fontSize={11} stroke="var(--muted-foreground)" />
                        <YAxis type="category" dataKey="name" fontSize={12} width={120} stroke="var(--muted-foreground)" />
                        <Tooltip contentStyle={tooltipStyle} />
                        <Bar dataKey="count" radius={[0, 4, 4, 0]}>
                          {speciesCounts.map((s, i) => <Cell key={s.name} fill={s.name.startsWith("Aedes") ? "#dc2626" : CHART[(i + 2) % CHART.length]} />)}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </CardContent>
              </Card>
              <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                {(species.data ?? []).map((s) => <SpeciesCard key={s.key} species={s} />)}
              </div>
            </TabsContent>

            <TabsContent value="containers">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
                {containerCounts.map((c) => (
                  <Card key={c.name} className="overflow-hidden">
                    <SiteImage category={CATEGORY_KEY[c.name] ?? "other"} className="aspect-[16/9] rounded-none" label={c.name} />
                    <div className="space-y-2 p-4">
                      <div className="flex items-center justify-between">
                        <p className="font-medium">{c.name}</p>
                        <Badge variant={c.positive / c.total > 0.5 ? "danger" : c.positive > 0 ? "warning" : "success"}>
                          {c.total ? Math.round((c.positive / c.total) * 100) : 0}% positive
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground">{c.total} checks · {c.positive} with larvae · standing water typically present</p>
                      <p className="text-xs"><b>Action:</b> <span className="text-muted-foreground">{CONTAINER_INFO[c.name] ?? CONTAINER_INFO.Other}</span></p>
                    </div>
                  </Card>
                ))}
              </div>
            </TabsContent>
          </Tabs>
        </div>
      )}
      <DetectionDialog record={open} onClose={() => setOpen(null)} />
    </>
  );
}
