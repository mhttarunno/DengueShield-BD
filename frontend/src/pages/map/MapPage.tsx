import L from "leaflet";
import { Cpu, Crosshair, Layers, MapPin, Search, Target, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Circle, CircleMarker, MapContainer, Marker, Popup, TileLayer, Tooltip as LTooltip, useMap } from "react-leaflet";
import { Link, useSearchParams } from "react-router-dom";
import {
  AIStatusBadge, DeviceStatusBadge, ErrorState, KeyValue, LoadingState, Notice, OriginBadge, PageHeader, ReadingBadge, RiskBadge, SiteStatusBadge, SourceBadge, VerificationBadge,
} from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/overlays";
import { Badge, Card, CardContent, CardHeader, CardTitle, Checkbox, Input } from "@/components/ui/primitives";
import { useDetections, useDevices, useLive, useLocations, useSites } from "@/hooks/queries";
import { formatDateTime } from "@/lib/format";
import { useTranslation } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { RISK_COLORS, RISK_ORDER } from "@/lib/status";
import type { BreedingSite, Device, Location } from "@/types";

const BD_CENTER: [number, number] = [23.45, 90.75];
const LEVEL_RANK = { low: 0, moderate: 1, high: 2, critical: 3 } as const;

type Selection = { kind: "device"; item: Device } | { kind: "site"; item: BreedingSite } | null;

function FlyTo({ target }: { target: [number, number, number] | null }) {
  const map = useMap();
  useEffect(() => {
    if (target) map.flyTo([target[0], target[1]], target[2], { duration: 0.8 });
  }, [target, map]);
  return null;
}

/**
 * Leaflet focuses the map container on mousedown (keyboard handler). It restores the window scroll
 * but not the scroll of our inner <main> container, so the page jumps mid-click and marker clicks
 * miss. Force preventScroll on that focus call.
 */
function PreventFocusScroll() {
  const map = useMap();
  useEffect(() => {
    const el = map.getContainer();
    const original = HTMLElement.prototype.focus;
    el.focus = (opts?: FocusOptions) => original.call(el, { ...opts, preventScroll: true });
  }, [map]);
  return null;
}

/** Keeps Leaflet sized to its card whenever the layout changes (sidebar collapse, panels, rotation). */
function AutoResize() {
  const map = useMap();
  useEffect(() => {
    const ro = new ResizeObserver(() => map.invalidateSize({ debounceMoveend: true }));
    ro.observe(map.getContainer());
    return () => ro.disconnect();
  }, [map]);
  return null;
}

/**
 * Touch screens: one finger scrolls the page, two fingers pan and zoom the map (Leaflet's pinch handler pans with the
 * fingers' midpoint). Without this a full-width map traps the page scroll. A one-finger drag shows a short hint.
 */
function TouchGestures({ onHint }: { onHint: (show: boolean) => void }) {
  const map = useMap();
  useEffect(() => {
    if (!window.matchMedia("(pointer: coarse)").matches) return;
    map.dragging.disable();
    const el = map.getContainer();
    let timer: number | undefined;
    const onMove = (e: TouchEvent) => {
      if (e.touches.length !== 1) { onHint(false); return; }
      onHint(true); window.clearTimeout(timer); timer = window.setTimeout(() => onHint(false), 1400);
    };
    el.addEventListener("touchmove", onMove, { passive: true });
    return () => { el.removeEventListener("touchmove", onMove); window.clearTimeout(timer); map.dragging.enable(); };
  }, [map, onHint]);
  return null;
}

/** Spread markers that share the same location so they don't overlap. */
function offset(lat: number, lng: number, index: number): [number, number] {
  if (index === 0) return [lat, lng];
  const angle = index * 2.4;
  const r = 0.0035 * Math.sqrt(index);
  return [lat + r * Math.sin(angle), lng + r * Math.cos(angle)];
}

/** Citizen reports get a distinct violet pin (a megaphone) instead of a risk-coloured circle. */
function citizenIcon(level: keyof typeof RISK_COLORS, resolved: boolean, selected: boolean) {
  const ring = resolved ? "#10b981" : RISK_COLORS[level];
  const size = selected ? 34 : 28;
  return L.divIcon({
    className: "citizen-marker",
    iconSize: [size, size],
    iconAnchor: [size / 2, size],
    popupAnchor: [0, -size + 4],
    html: `<div style="width:${size}px;height:${size}px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:#7c3aed;border:3px solid ${ring};box-shadow:0 2px 6px rgba(0,0,0,.35);display:flex;align-items:center;justify-content:center">`
      + `<svg style="transform:rotate(45deg)" width="${size / 2}" height="${size / 2}" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m3 11 18-5v12L3 14v-3z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/></svg></div>`,
  });
}

/** Opens and centres a site given by ?site= once the data has loaded (e.g. from a citizen report result). */
function useFocusSite(items: BreedingSite[] | undefined, onFocus: (s: BreedingSite) => void) {
  const [params] = useSearchParams();
  const focusId = params.get("site");
  const [done, setDone] = useState<string | null>(null);
  useEffect(() => {
    if (!focusId || done === focusId || !items) return;
    const site = items.find((s) => s.id === focusId);
    if (site) {
      onFocus(site);
      setDone(focusId);
    }
  }, [focusId, items, done, onFocus]);
}

function SelectionPanel({ sel, onClose }: { sel: NonNullable<Selection>; onClose: () => void }) {
  const deviceId = sel.kind === "device" ? sel.item.id : sel.item.device_id;
  const live = useLive({ device_id: deviceId ?? "__none__" });
  const det = useDetections({ ...(sel.kind === "site" ? { area: sel.item.area } : { device_id: sel.item.id }), limit: 200 });
  const readings = deviceId ? live.data?.devices[0]?.readings ?? [] : [];
  const history = (det.data?.items ?? []).filter((d) => (sel.kind === "site" ? d.site_id === sel.item.id : true)).slice(0, 5);
  const level = sel.kind === "site" ? sel.item.risk.level : null;
  const { t, tx, isBn, locale } = useTranslation();
  const citizen = sel.kind === "site" ? sel.item.citizen : null;

  return (
    <Card>
      <CardHeader className="flex-row items-start justify-between">
        <div>
          <p className="text-xs uppercase tracking-wide text-muted-foreground">{sel.kind === "device" ? t("mapPage.monitoringDevice") : t("mapPage.breedingSite")}</p>
          <CardTitle className="mt-1 flex flex-wrap items-center gap-2">{sel.item.name} <OriginBadge demo={sel.item.demo} /></CardTitle>
          <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground"><MapPin className="size-3" /> {sel.item.location_name}, {sel.item.area}</p>
        </div>
        <Button variant="ghost" size="icon-sm" onClick={onClose} aria-label={t("ui.closeDetails")}><X /></Button>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="divide-y">
          {sel.kind === "site" ? (
            <>
              <KeyValue label={t("mapPage.siteId")} value={sel.item.id} />
              <KeyValue label={t("sites.th.source")} value={<SourceBadge source={sel.item.source} />} />
              {citizen && (
                <>
                  <KeyValue label={t("sites.kv.trackingId")} value={<span className="font-mono">{citizen.tracking_id}</span>} />
                  <KeyValue label={t("citizen.result.verification")} value={<VerificationBadge status={sel.item.verification_status} />} />
                  <KeyValue label={t("sites.kv.aiStatus")} value={<AIStatusBadge status={citizen.ai_status} />} />
                  {citizen.area_description && <KeyValue label={t("sites.kv.reportedArea")} value={citizen.area_description} />}
                </>
              )}
              <KeyValue label={t("mapPage.sourceType")} value={tx(`categories.${sel.item.category}`, sel.item.category_label)} />
              <KeyValue label={t("mapPage.larvaeStatus")} value={sel.item.larvae_detected
                ? (citizen && sel.item.verification_status !== "verified"
                  ? <Badge variant="warning">{t("sites.larvaeSuspected", { count: sel.item.larva_count })}</Badge>
                  : <Badge variant="danger">{t("detect.detectedN", { n: sel.item.larva_count })}</Badge>)
                : <Badge variant="success">{t("ui.notDetected")}</Badge>} />
              <KeyValue label={t("ui.species")} value={sel.item.species_name ? <i>{sel.item.species_name}</i> : "—"} />
              <KeyValue label={t("ui.status")} value={<SiteStatusBadge status={sel.item.status} />} />
              <KeyValue label={t("mapPage.riskClass")} value={<RiskBadge level={sel.item.risk.level} score={sel.item.risk.score} />} />
              <KeyValue label={t("ui.deviceId")} value={sel.item.device_id ?? t("mapPage.manual")} />
            </>
          ) : (
            <>
              <KeyValue label={t("ui.deviceId")} value={sel.item.id} />
              <KeyValue label={t("ui.type")} value={tx(`deviceType.${sel.item.type}Long`, sel.item.type_label)} />
              <KeyValue label={t("ui.status")} value={<DeviceStatusBadge status={sel.item.status} />} />
              <KeyValue label={t("mapPage.linkedSites")} value={sel.item.linked_sites.join(", ") || "—"} />
            </>
          )}
        </div>
        {readings.length > 0 && (
          <div>
            <p className="mb-1.5 text-sm font-semibold">{t("mapPage.readings")}</p>
            <div className="grid grid-cols-2 gap-1.5">
              {readings.slice(0, 8).map((r) => (
                <div key={r.key} className="rounded-md border p-2">
                  <p className="truncate text-[11px] text-muted-foreground" title={r.label}>{isBn ? tx(`sensors.${r.key}`, r.label) : r.label}</p>
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-sm font-semibold tabular-nums">{r.value} <span className="text-[10px] font-normal">{r.unit !== "pH" && r.unit}</span></span>
                    <ReadingBadge status={r.status} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
        <div>
          <p className="mb-1.5 text-sm font-semibold">{t("mapPage.history")}</p>
          {history.length === 0 ? <p className="text-xs text-muted-foreground">{t("mapPage.noHistory")}</p> : (
            <ul className="space-y-1 text-xs">
              {history.map((d) => (
                <li key={d.id} className="flex justify-between gap-2 rounded bg-muted/50 px-2 py-1">
                  <span>{formatDateTime(d.timestamp, locale)}</span>
                  <span>{d.larvae_detected ? t("mapPage.larvaeN", { n: d.larva_count }) : t("detect.larvaeNo")}{d.species_name ? ` · ${d.species_name}` : ""}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
        {level && <Notice tone={LEVEL_RANK[level] >= 2 ? "red" : "green"}><b>{t("mapPage.recommended")}</b> {t(`mapPage.recommend.${level}`)}</Notice>}
        <Button variant="outline" size="sm" className="w-full" asChild>
          <Link to={sel.kind === "site" ? `/breeding-sites?site=${sel.item.id}` : `/devices/${sel.item.id}`}>{t("mapPage.openRecord")}</Link>
        </Button>
      </CardContent>
    </Card>
  );
}

export default function MapPage() {
  const sites = useSites();
  const devices = useDevices();
  const { data: meta } = useLocations();
  const [layers, setLayers] = useState({ devices: true, sites: true, citizen: true, resolved: true, zones: true });
  const [legendOpen, setLegendOpen] = useState(false);
  const [touchHint, setTouchHint] = useState(false);
  const { t, tx, num } = useTranslation();
  const [riskFilter, setRiskFilter] = useState("all");
  const [detection, setDetection] = useState("all");
  const [query, setQuery] = useState("");
  const [fly, setFly] = useState<[number, number, number] | null>(null);
  const [selected, setSelected] = useState<Selection>(null);

  const focusSite = useCallback((s: BreedingSite) => {
    setSelected({ kind: "site", item: s });
    setFly([s.lat, s.lng, 15]);
  }, []);
  useFocusSite(sites.data?.items, focusSite);

  const visibleSites = useMemo(() => (sites.data?.items ?? []).filter((s) => {
    const resolved = s.status === "resolved" || s.status === "cleaned";
    const citizen = s.source === "citizen_report";
    if (citizen && !layers.citizen) return false;
    if (resolved && !layers.resolved) return false;
    if (!citizen && !resolved && !layers.sites) return false;
    if (riskFilter !== "all" && s.risk.level !== riskFilter) return false;
    if (detection === "larvae" && !s.larvae_detected) return false;
    if (detection === "aedes" && !(s.species ?? "").startsWith("aedes")) return false;
    if (detection === "no_larvae" && s.larvae_detected) return false;
    return true;
  }), [sites.data, layers, riskFilter, detection]);

  const zones = useMemo(() => {
    const m = new Map<string, { loc: Location; level: keyof typeof RISK_COLORS }>();
    for (const s of sites.data?.items ?? []) {
      if (s.status === "resolved" || s.status === "cleaned") continue;
      const loc = meta?.locations.find((l) => l.id === s.location_id);
      if (!loc) continue;
      const cur = m.get(loc.id);
      if (!cur || LEVEL_RANK[s.risk.level] > LEVEL_RANK[cur.level]) m.set(loc.id, { loc, level: s.risk.level });
    }
    return [...m.values()];
  }, [sites.data, meta]);

  const regional = useMemo(() => (meta?.areas ?? []).map((area) => {
    const s = (sites.data?.items ?? []).filter((x) => x.area === area);
    const d = (devices.data?.items ?? []).filter((x) => x.area === area);
    return {
      area, sites: s.length, high: s.filter((x) => LEVEL_RANK[x.risk.level] >= 2).length,
      larvae: s.filter((x) => x.larvae_detected).length, online: d.filter((x) => x.status === "online").length, devices: d.length,
    };
  }), [meta, sites.data, devices.data]);

  const search = () => {
    const term = query.trim().toLowerCase();
    if (!term) return;
    const loc = meta?.locations.find((l) => `${l.name} ${l.area} ${l.zone}`.toLowerCase().includes(term));
    if (loc) setFly([loc.lat, loc.lng, 14]);
  };

  const err = sites.error || devices.error;
  return (
    <>
      <PageHeader title={t("mapPage.title")} description={t("mapPage.desc")} />
      <div className="mb-4"><Notice tone="amber" icon={<MapPin />}><b>{t("mapPage.demo")}</b> {t("mapPage.demoBody")}</Notice></div>
      {err ? <ErrorState error={err} /> : (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
          <div className="space-y-4">
            <Card className="p-3">
              <div className="grid grid-cols-1 gap-2 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)]">
                <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); search(); }}>
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-2.5 size-4 text-muted-foreground" />
                    <Input className="pl-9" type="search" placeholder={t("mapPage.searchPh")} aria-label={t("mapPage.searchPh")} value={query} onChange={(e) => setQuery(e.target.value)} list="map-locations" />
                    <datalist id="map-locations">{meta?.locations.map((l) => <option key={l.id} value={l.zone} />)}</datalist>
                  </div>
                  <Button type="submit" variant="outline" size="icon" aria-label={t("mapPage.find")}><Crosshair /></Button>
                </form>
                <Select ariaLabel={t("mapPage.riskFilter")} value={riskFilter} onValueChange={setRiskFilter} options={[{ value: "all", label: t("mapPage.allRisk") }, ...RISK_ORDER.map((r) => ({ value: r, label: t("risk.levelRisk", { level: t(`risk.${r}`) }) }))]} />
                <Select ariaLabel={t("mapPage.detectionType")} value={detection} onValueChange={setDetection} options={[
                  { value: "all", label: t("mapPage.allDetection") }, { value: "larvae", label: t("detect.larvaeYes") },
                  { value: "aedes", label: t("mapPage.aedes") }, { value: "no_larvae", label: t("detect.larvaeNo") },
                ]} />
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-4 text-sm">
                <span className="flex items-center gap-1 text-xs font-medium text-muted-foreground"><Layers className="size-3.5" /> {t("mapPage.layers")}</span>
                {([["devices", t("mapPage.layerDevices")], ["sites", t("mapPage.layerSites")], ["citizen", t("map.citizenLayer")], ["resolved", t("mapPage.layerResolved")], ["zones", t("mapPage.layerZones")]] as const).map(([k, label]) => (
                  <label key={k} className="flex cursor-pointer items-center gap-1.5">
                    <Checkbox checked={layers[k]} onCheckedChange={(c) => setLayers((l) => ({ ...l, [k]: !!c }))} /> {label}
                  </label>
                ))}
                <Button variant="ghost" size="sm" onClick={() => setFly([BD_CENTER[0], BD_CENTER[1], 7])}>{t("mapPage.reset")}</Button>
              </div>
            </Card>

            <Card className="relative h-[clamp(340px,64dvh,620px)] overflow-hidden">
              {sites.isLoading || devices.isLoading ? <div className="p-6"><LoadingState label={t("mapPage.loading")} /></div> : (
                <MapContainer center={BD_CENTER} zoom={7} scrollWheelZoom className="h-full w-full">
                  <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                  <FlyTo target={fly} />
                  <PreventFocusScroll />
                  <AutoResize />
                  <TouchGestures onHint={setTouchHint} />
                  {layers.zones && zones.map((z) => (
                    <Circle key={z.loc.id} interactive={false} center={[z.loc.lat, z.loc.lng]} radius={LEVEL_RANK[z.level] >= 2 ? 1800 : 1100}
                      pathOptions={{ color: RISK_COLORS[z.level], fillColor: RISK_COLORS[z.level], fillOpacity: 0.12, weight: 1, dashArray: "4 4" }} />
                  ))}
                  {layers.devices && (devices.data?.items ?? []).map((d, i) => (
                    <CircleMarker key={d.id} center={offset(d.lat, d.lng, (i % 2) + 1)} radius={7}
                      pathOptions={{ color: "#fff", weight: 2, fillColor: d.status === "online" ? "#2563eb" : d.status === "offline" ? "#64748b" : "#f59e0b", fillOpacity: 1 }}
                      eventHandlers={{ click: () => setSelected({ kind: "device", item: d }) }}>
                      <LTooltip>{d.id} · {t(`deviceStatus.${d.status}`)}</LTooltip>
                      <Popup>
                        <b>{d.name}</b><br />{d.id} · {tx(`deviceType.${d.type}`, d.type_label)}<br />{t("mapPage.popupDevice", { status: t(`deviceStatus.${d.status}`), n: d.battery })}<br />{d.location_name}
                      </Popup>
                    </CircleMarker>
                  ))}
                  {visibleSites.map((s, i) => {
                    const resolved = s.status === "resolved" || s.status === "cleaned";
                    if (s.source === "citizen_report" && s.citizen) {
                      const c = s.citizen;
                      const isSel = selected?.kind === "site" && selected.item.id === s.id;
                      return (
                        <Marker key={s.id} position={offset(s.lat, s.lng, i % 7)} icon={citizenIcon(s.risk.level, resolved, isSel)} zIndexOffset={isSel ? 1000 : 500}
                          eventHandlers={{ click: () => setSelected({ kind: "site", item: s }) }}>
                          <LTooltip>{c.tracking_id} · {t("source.citizen_report")}</LTooltip>
                          <Popup>
                            <b>{t("source.citizen_report")} · {c.tracking_id}</b><br />
                            {s.location_name}{c.area_description ? ` · ${c.area_description}` : ""}<br />
                            {tx(`categories.${s.category}`, s.category_label)}<br />
                            {t("citizen.result.larvae")}: {s.larvae_detected ? t("sites.larvaeSuspected", { count: s.larva_count }) : t("sites.noLarvae")}<br />
                            {t(`aiStatus.${c.ai_status}`)}<br />
                            {t(`verification.${s.verification_status}`)}
                          </Popup>
                        </Marker>
                      );
                    }
                    return (
                      <CircleMarker key={s.id} center={offset(s.lat, s.lng, i % 7)} radius={resolved ? 6 : 6 + LEVEL_RANK[s.risk.level] * 2}
                        pathOptions={{ color: resolved ? "#10b981" : "#fff", weight: 2, fillColor: resolved ? "#d1fae5" : RISK_COLORS[s.risk.level], fillOpacity: 0.95 }}
                        eventHandlers={{ click: () => setSelected({ kind: "site", item: s }) }}>
                        <LTooltip>{s.id} · {t(`risk.${s.risk.level}`)}</LTooltip>
                        <Popup>
                          <b>{s.name}</b> ({s.id})<br />{tx(`categories.${s.category}`, s.category_label)} · {s.location_name}<br />
                          {t("mapPage.popupLarvae", { value: s.larvae_detected ? t("mapPage.popupDetected", { n: s.larva_count }) : t("ui.notDetected") })}{s.species_name ? ` · ${s.species_name}` : ""}<br />
                          {t("mapPage.popupRisk", { level: t(`risk.${s.risk.level}`), score: s.risk.score, status: tx(`siteStatus.${s.status}`, s.status) })}
                        </Popup>
                      </CircleMarker>
                    );
                  })}
                </MapContainer>
              )}
              {touchHint && (
                <div aria-hidden className="pointer-events-none absolute inset-0 z-[450] flex items-center justify-center bg-black/35 p-6 text-center text-sm font-medium text-white">
                  {t("map.twoFingers")}
                </div>
              )}
              {/* legend: always open from sm up; on phones it folds away so it doesn't cover the map */}
              <button type="button" onClick={() => setLegendOpen((o) => !o)} aria-expanded={legendOpen}
                className="glass absolute bottom-3 left-3 z-[400] flex h-11 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold shadow-lg sm:hidden">
                <Layers className="size-4" /> {legendOpen ? t("map.hideLegend") : t("map.showLegend")}
              </button>
              <div className={cn("glass absolute bottom-3 left-3 z-[400] rounded-xl border p-2.5 text-xs shadow-lg max-sm:bottom-16", legendOpen ? "block" : "hidden sm:block")}>
                <p className="mb-1 font-semibold">{t("map.legend")}</p>
                {RISK_ORDER.map((r) => <p key={r} className="flex items-center gap-1.5"><span className="size-2.5 rounded-full" style={{ background: RISK_COLORS[r] }} />{t("mapPage.riskSite", { level: t(`risk.${r}`) })}</p>)}
                <p className="flex items-center gap-1.5"><span className="size-2.5 rotate-45 rounded-[50%_50%_50%_0] bg-violet-600" />{t("map.citizenLegend")}</p>
                <p className="flex items-center gap-1.5"><span className="size-2.5 rounded-full border border-emerald-500 bg-emerald-100" />{t("mapPage.resolvedSite")}</p>
                <p className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-blue-600" />{t("mapPage.deviceOnline")}</p>
                <p className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-slate-500" />{t("mapPage.deviceOffline")}</p>
              </div>
            </Card>
          </div>

          <div className="space-y-4">
            {selected ? <SelectionPanel sel={selected} onClose={() => setSelected(null)} /> : (
              <Card className="p-5 text-sm text-muted-foreground">
                <p className="flex items-center gap-2 font-medium text-foreground"><Target className="size-4 text-primary" /> {t("mapPage.selectMarker")}</p>
                <p className="mt-1">{t("mapPage.hint")}</p>
              </Card>
            )}
            <Card>
              <CardHeader><CardTitle>{t("mapPage.regional")}</CardTitle></CardHeader>
              <CardContent className="space-y-2">
                {regional.map((r) => {
                  const loc = meta?.locations.find((l) => l.area === r.area);
                  return (
                    <button key={r.area} onClick={() => loc && setFly([loc.lat, loc.lng, 11])} className="w-full cursor-pointer rounded-lg border p-3 text-left hover:bg-muted/50">
                      <div className="flex items-center justify-between">
                        <span className="font-medium">{r.area}</span>
                        {r.high > 0 ? <Badge variant="danger">{t("mapPage.highRisk", { n: r.high })}</Badge> : <Badge variant="success">{t("mapPage.noHighRisk")}</Badge>}
                      </div>
                      <div className="mt-1.5 grid grid-cols-3 gap-2 text-xs text-muted-foreground">
                        <span><b className="text-foreground">{num(r.sites)}</b> {t("mapPage.sites")}</span>
                        <span><b className="text-foreground">{num(r.larvae)}</b> {t("mapPage.withLarvae")}</span>
                        <span className="flex items-center gap-1"><Cpu className="size-3" /><b className="text-foreground">{num(r.online)}/{num(r.devices)}</b> {t("mapPage.online")}</span>
                      </div>
                    </button>
                  );
                })}
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </>
  );
}
