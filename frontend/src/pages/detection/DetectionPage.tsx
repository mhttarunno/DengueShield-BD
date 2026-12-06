import { Bug, Camera, Container, Eye, ImageUp, Microscope, ScanSearch, ShieldAlert } from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { SpeciesCard } from "@/components/detection/SpeciesCard";
import { SiteImage } from "@/components/shared/illustrations";
import { tooltipStyle } from "@/components/shared/HistoryChart";
import { EmptyState, ErrorState, GridSkeleton, KeyValue, Notice, OriginBadge, PageHeader, RiskBadge, StatCard } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, Select, Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/overlays";
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/primitives";
import { useDetections, useLocations, useSpecies } from "@/hooks/queries";
import { formatDateTime } from "@/lib/format";
import { CHART } from "@/lib/status";
import { useTranslation } from "@/lib/i18n";
import { titleCase } from "@/lib/utils";
import type { DetectionRecord } from "@/types";

const CATEGORY_KEY: Record<string, string> = {
  "Flower Pot": "flower_pot", Bucket: "bucket", Tire: "tire", Drain: "drain", "Water Tank": "water_tank", "Plastic Container": "plastic_container",
  "Coconut Shell": "coconut_shell", Bottle: "bottle", Puddle: "puddle", "Open Water Storage": "open_water_storage", "Construction Site": "construction_site", Other: "other",
};

/** Container label from the API ("Flower Pot") → category key → localised name. */
function useContainerName() {
  const { tx } = useTranslation();
  return (label: string | null | undefined) => (label ? tx(`categories.${CATEGORY_KEY[label] ?? "other"}`, label) : "—");
}

function DetectionDialog({ record, onClose }: { record: DetectionRecord | null; onClose: () => void }) {
  const { t, tx, locale } = useTranslation();
  const containerName = useContainerName();
  return (
    <Dialog open={!!record} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-2xl">
        {record && (
          <>
            <DialogHeader>
              <DialogTitle>{t("detect.dialogTitle", { id: record.id })}</DialogTitle>
              <DialogDescription>{formatDateTime(record.timestamp, locale)} · {record.location_name}, {record.area}</DialogDescription>
            </DialogHeader>
            <div className="grid grid-cols-1 gap-5 overflow-y-auto p-5 sm:grid-cols-2">
              <div>
                <div className="relative">
                  <SiteImage category={CATEGORY_KEY[record.container ?? "Other"] ?? "other"} className="aspect-[4/3]" label={t("detect.imagePlaceholder")} />
                  {record.larvae_detected && Array.from({ length: Math.min(5, record.larva_count) }).map((_, i) => (
                    <span key={i} className="absolute rounded-sm border-2 border-amber-400" style={{ left: `${15 + ((i * 17) % 60)}%`, top: `${20 + ((i * 23) % 50)}%`, width: "10%", height: "8%" }} />
                  ))}
                </div>
                <p className="mt-2 text-xs text-muted-foreground">{t("detect.imageNote")}</p>
              </div>
              <div className="divide-y">
                <KeyValue label={t("ui.source")} value={tx(`detSource.${record.source}`, titleCase(record.source))} />
                <KeyValue label={t("detect.detectionType")} value={titleCase(record.detection_type)} />
                <KeyValue label={t("ui.larvae")} value={record.larvae_detected ? <Badge variant="danger">{t("detect.detectedN", { n: record.larva_count })}</Badge> : <Badge variant="success">{t("ui.notDetected")}</Badge>} />
                <KeyValue label={t("ui.species")} value={record.species_name ? <i>{record.species_name}</i> : "—"} />
                <KeyValue label={t("ui.container")} value={containerName(record.container)} />
                <KeyValue label={t("ui.confidence")} value={t("detect.confidenceSim", { pct: Math.round(record.confidence * 100) })} />
                <KeyValue label={t("ui.risk")} value={<RiskBadge level={record.risk_level} />} />
                <KeyValue label={t("ui.device")} value={record.device_id ? <Link className="text-primary hover:underline" to={`/devices/${record.device_id}`}>{record.device_id}</Link> : "—"} />
                <KeyValue label={t("ui.breedingSite")} value={record.site_id ? <Link className="text-primary hover:underline" to={`/breeding-sites?site=${record.site_id}`}>{record.site_id}</Link> : "—"} />
              </div>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

export default function DetectionPage() {
  const { t, tx, locale, num } = useTranslation();
  const containerName = useContainerName();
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
        title={t("detect.title")}
        description={t("detect.desc")}
        actions={<Button asChild><Link to="/analyzer"><ImageUp /> {t("detect.analyzeNew")}</Link></Button>}
      />
      {error ? <ErrorState error={error} onRetry={refetch} /> : isLoading ? <GridSkeleton count={4} /> : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label={t("detect.records")} value={items.length} icon={<ScanSearch />} explanation={t("detect.recordsExp")} />
            <StatCard label={t("detect.positive")} value={positives.length} icon={<Bug />} tone="amber" explanation={t("detect.positiveExp", { n: positives.reduce((a, d) => a + d.larva_count, 0) })} />
            <StatCard label={t("detect.aedes")} value={aedes.length} icon={<ShieldAlert />} tone="red" explanation={t("detect.aedesExp")} />
            <StatCard label={t("detect.containers")} value={containerCounts.length} icon={<Container />} tone="blue" explanation={t("detect.containersExp")} />
          </div>

          <Card className="p-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <Select ariaLabel={t("ui.area")} value={area} onValueChange={setArea} options={[{ value: "all", label: t("ui.allAreas") }, ...(meta?.areas ?? []).map((a) => ({ value: a, label: a }))]} />
              <Select ariaLabel={t("ui.larvae")} value={larvae} onValueChange={setLarvae} options={[{ value: "all", label: t("detect.larvaeAny") }, { value: "yes", label: t("detect.larvaeYes") }, { value: "no", label: t("detect.larvaeNo") }]} />
              <Select ariaLabel={t("ui.source")} value={source} onValueChange={setSource} options={[{ value: "all", label: t("ui.allSources") }, ...(["device_camera", "field_inspection", "user_upload", "citizen_report"] as const).map((v) => ({ value: v, label: t(`detSource.${v}`) }))]} />
            </div>
          </Card>

          <Tabs defaultValue="larvae">
            <TabsList>
              <TabsTrigger value="larvae"><Bug /> {t("detect.tabLarvae")}</TabsTrigger>
              <TabsTrigger value="species"><Microscope /> {t("detect.tabSpecies")}</TabsTrigger>
              <TabsTrigger value="containers"><Container /> {t("detect.tabContainers")}</TabsTrigger>
            </TabsList>

            <TabsContent value="larvae">
              <Card>
                <CardHeader><CardTitle>{t("detect.results")}</CardTitle><CardDescription>{t("detect.resultsDesc")}</CardDescription></CardHeader>
                <CardContent className="overflow-x-auto">
                  {items.length === 0 ? <EmptyState title={t("detect.noMatch")} /> : (
                    <table className="w-full min-w-[820px] text-sm">
                      <thead className="text-left text-xs text-muted-foreground">
                        <tr className="border-b"><th className="py-2">{t("ui.time")}</th><th>{t("ui.location")}</th><th>{t("ui.source")}</th><th>{t("ui.container")}</th><th>{t("ui.larvae")}</th><th>{t("ui.species")}</th><th>{t("ui.confidence")}</th><th>{t("ui.risk")}</th><th className="relative"><span className="sr-only">{t("devices.view")}</span></th></tr>
                      </thead>
                      <tbody>
                        {items.slice(0, 60).map((d) => (
                          <tr key={d.id} onClick={() => setOpen(d)} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), setOpen(d))} tabIndex={0} className="cursor-pointer border-b last:border-0 hover:bg-muted/50 focus-visible:bg-muted/60 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary">
                            <td className="py-2.5 whitespace-nowrap">{formatDateTime(d.timestamp, locale)} <OriginBadge demo={d.demo} className="ml-1" /></td>
                            <td><p className="font-medium">{d.location_name}</p><p className="text-xs text-muted-foreground">{d.area}</p></td>
                            <td><span className="inline-flex items-center gap-1 text-xs">{d.source === "device_camera" && <Camera className="size-3.5" />}{tx(`detSource.${d.source}`, titleCase(d.source))}</span></td>
                            <td>{containerName(d.container)}</td>
                            <td>{d.larvae_detected ? <Badge variant="danger">{num(d.larva_count)}</Badge> : <Badge variant="muted">{t("ui.none")}</Badge>}</td>
                            <td className="italic">{d.species_name ?? "—"}</td>
                            <td className="tabular-nums">{num(Math.round(d.confidence * 100))}%</td>
                            <td><RiskBadge level={d.risk_level} /></td>
                            <td><Eye className="size-4 text-muted-foreground" /></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                  {items.length > 60 && <p className="mt-3 text-xs text-muted-foreground">{t("detect.showing", { shown: 60, total: items.length })}</p>}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="species" className="space-y-6">
              <Notice tone="blue">
                <b>{t("detect.vectorNote")}</b> <i>Aedes aegypti</i> {t("detect.primary")} <i>Aedes albopictus</i> {t("detect.secondary")} {t("detect.vectorBody")}{" "}
                <i>Culex</i> {t("detect.and")} <i>Anopheles</i> {t("detect.otherDiseases")}
              </Notice>
              <Card>
                <CardHeader><CardTitle>{t("detect.identified")}</CardTitle></CardHeader>
                <CardContent className="h-64">
                  {speciesCounts.length === 0 ? <EmptyState title={t("detect.noSpecies")} /> : (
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
                    <SiteImage category={CATEGORY_KEY[c.name] ?? "other"} className="aspect-[16/9] rounded-none" label={containerName(c.name)} />
                    <div className="space-y-2 p-4">
                      <div className="flex items-center justify-between">
                        <p className="font-medium">{containerName(c.name)}</p>
                        <Badge variant={c.positive / c.total > 0.5 ? "danger" : c.positive > 0 ? "warning" : "success"}>
                          {t("detect.pctPositive", { pct: c.total ? Math.round((c.positive / c.total) * 100) : 0 })}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground">{t("detect.checks", { total: c.total, positive: c.positive })}</p>
                      <p className="text-xs"><b>{t("ui.action")}</b> <span className="text-muted-foreground">{tx(`detect.containerTips.${CATEGORY_KEY[c.name] ?? "other"}`, t("detect.containerTips.other"))}</span></p>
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
