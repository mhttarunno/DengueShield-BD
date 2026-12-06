import { Ban, Brush, CheckCircle2, ClipboardCheck, Cpu, Eye, Flag, LayoutGrid, List, Lock, MapPin, Megaphone, Plus, Search, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { RiskBreakdown } from "@/components/shared/RiskBreakdown";
import { SiteImage } from "@/components/shared/illustrations";
import {
  AIStatusBadge, EmptyState, ErrorState, GridSkeleton, KeyValue, LoadingState, Notice, OriginBadge, PageHeader, RiskBadge, SiteStatusBadge, SourceBadge, VerificationBadge,
} from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, Select } from "@/components/ui/overlays";
import { Badge, Card, Input } from "@/components/ui/primitives";
import { useLocations, useSite, useSiteCategories, useSiteMutations, useSites } from "@/hooks/queries";
import { absoluteUrl } from "@/lib/api";
import { formatDate, formatDateTime, timeAgo } from "@/lib/format";
import { useTranslation, type TKey } from "@/lib/i18n";
import { RISK_COLORS, RISK_ORDER } from "@/lib/status";
import { cn, titleCase } from "@/lib/utils";
import type { BreedingSite, BreedingSiteDetail, SiteAction } from "@/types";
import { NoteForm, RegisterSiteDialog } from "./SiteForms";

const STATUSES = ["active", "under_inspection", "follow_up", "cleaned", "resolved"];
const SOURCES = ["citizen_report", "iot_detected", "ai_detected", "manual"];
const ACTIONS: { key: SiteAction; icon: React.ReactNode; variant: "default" | "outline" }[] = [
  { key: "inspected", icon: <ClipboardCheck />, variant: "outline" },
  { key: "cleaned", icon: <Brush />, variant: "outline" },
  { key: "resolved", icon: <CheckCircle2 />, variant: "default" },
  { key: "follow_up", icon: <Flag />, variant: "outline" },
];
const VERIFY_ACTIONS: { key: SiteAction; icon: React.ReactNode; variant: "default" | "outline"; show: (s: BreedingSite) => boolean }[] = [
  { key: "review", icon: <Eye />, variant: "outline", show: (s) => s.verification_status === "pending" },
  { key: "verify", icon: <ShieldCheck />, variant: "default", show: (s) => s.verification_status === "pending" || s.verification_status === "under_review" },
  { key: "reject", icon: <Ban />, variant: "outline", show: (s) => s.verification_status === "pending" || s.verification_status === "under_review" },
];

/** Citizen-reported larvae are an AI suspicion until a field officer verifies the site. */
function larvaeLabel(s: BreedingSite, t: ReturnType<typeof useTranslation>["t"]) {
  const unverified = s.source === "citizen_report" && s.verification_status !== "verified";
  if (!s.larvae_detected) return <Badge variant="success">{t("sites.noLarvae")}</Badge>;
  return <Badge variant={unverified ? "warning" : "danger"}>{unverified ? t("sites.larvaeSuspected", { count: s.larva_count }) : t("sites.larvae", { count: s.larva_count })}</Badge>;
}

function SitePhoto({ site, alt }: { site: BreedingSite; alt: string }) {
  const { t, tx } = useTranslation();
  const [failed, setFailed] = useState(false);
  const url = site.citizen?.image_url;
  if (url && !failed) {
    return (
      <figure className="overflow-hidden rounded-xl border">
        <img src={absoluteUrl(url)} alt={alt} className="aspect-[16/8] w-full bg-muted object-cover" onError={() => setFailed(true)} />
        <figcaption className="border-t bg-muted/40 px-3 py-1.5 text-xs text-muted-foreground">{t("sites.citizenPhoto")}</figcaption>
      </figure>
    );
  }
  return <SiteImage category={site.category} className="aspect-[16/8]" label={`${tx(`categories.${site.category}`, site.category_label)} · ${t("sites.imagePlaceholder")}`} />;
}

function CitizenSection({ data }: { data: BreedingSiteDetail }) {
  const { t, digits } = useTranslation();
  const c = data.citizen!;
  return (
    <div className="rounded-xl border border-violet-200 bg-violet-50/50 p-4 dark:border-violet-900 dark:bg-violet-950/20">
      <p className="mb-2 flex items-center gap-2 text-sm font-semibold"><Megaphone className="size-4 text-violet-600" /> {t("sites.verifyTitle")}</p>
      <div className="divide-y">
        <KeyValue label={t("sites.kv.trackingId")} value={<span className="font-mono">{c.tracking_id}</span>} />
        {c.area_description && <KeyValue label={t("sites.kv.reportedArea")} value={c.area_description} />}
        {c.landmark && <KeyValue label={t("sites.kv.landmark")} value={c.landmark} />}
        <KeyValue label={t("sites.kv.location")} value={c.gps ? `${t("sites.gps")} · ${digits(`${c.gps.lat.toFixed(5)}, ${c.gps.lng.toFixed(5)}`)}` : t("sites.approxArea")} />
        <KeyValue label={t("sites.kv.aiStatus")} value={<AIStatusBadge status={c.ai_status} />} />
        <KeyValue label={t("sites.kv.contact")} value={<span className="inline-flex items-center gap-1"><Lock className="size-3" />{c.contact_provided ? t("sites.contactPrivate") : t("sites.contactNone")}</span>} />
      </div>
      {c.description && (
        <div className="mt-2 rounded-lg bg-card p-3 text-sm">
          <p className="text-xs text-muted-foreground">{t("sites.kv.citizenNote")}</p>
          <p className="whitespace-pre-line">{c.description}</p>
        </div>
      )}
    </div>
  );
}

function SiteDetail({ id, onClose }: { id: string | null; onClose: () => void }) {
  const { data, isLoading, error } = useSite(id);
  const { action } = useSiteMutations();
  const { t, tx, num, locale } = useTranslation();
  const isCitizen = data?.source === "citizen_report";
  const verifyActions = data && isCitizen ? VERIFY_ACTIONS.filter((a) => a.show(data)) : [];
  return (
    <Dialog open={!!id} onOpenChange={(o) => !o && onClose()}>
      <DialogContent side="right" className="overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{data ? `${data.id} · ${data.name}` : t("sites.detailFallback")}</DialogTitle>
          <DialogDescription>{data ? `${data.location_name}, ${tx(`areas.${data.area}`, data.area)}` : t("sites.loadingDetails")}</DialogDescription>
        </DialogHeader>
        <div className="space-y-6 p-5">
          {error ? <ErrorState error={error} /> : isLoading || !data ? <LoadingState /> : (
            <>
              <SitePhoto site={data} alt={`${data.name}`} />
              <div className="flex flex-wrap gap-2">
                <OriginBadge demo={data.demo} />
                <SourceBadge source={data.source} />
                {isCitizen && <VerificationBadge status={data.verification_status} />}
                <SiteStatusBadge status={data.status} />
                <RiskBadge level={data.risk.level} score={data.risk.score} />
                {larvaeLabel(data, t)}
                {data.species_name && <Badge variant="outline"><i>{data.species_name}</i></Badge>}
              </div>

              {isCitizen && (
                <>
                  <CitizenSection data={data} />
                  {verifyActions.length > 0 && (
                    <div>
                      <Notice tone="blue">{t("sites.verifyHelp")}</Notice>
                      <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                        {verifyActions.map((a) => (
                          <Button key={a.key} variant={a.variant} size="sm" disabled={action.isPending} onClick={() => action.mutate({ id: data.id, action: a.key })}>
                            {a.icon} {t(`sites.actions.${a.key}` as TKey)}
                          </Button>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}

              <div>
                <p className="mb-2 text-sm font-semibold">{t("sites.management")}</p>
                <div className="grid grid-cols-2 gap-2">
                  {ACTIONS.map((a) => (
                    <Button key={a.key} variant={a.variant} size="sm" disabled={action.isPending} onClick={() => action.mutate({ id: data.id, action: a.key })}>
                      {a.icon} {t(`sites.actions.${a.key}` as TKey)}
                    </Button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-1 gap-x-6 sm:grid-cols-2">
                <div className="divide-y">
                  <KeyValue label={t("sites.kv.sourceType")} value={tx(`categories.${data.category}`, data.category_label)} />
                  <KeyValue label={t("sites.kv.firstDetected")} value={formatDate(data.first_detected, locale)} />
                  <KeyValue label={t("sites.kv.lastInspected")} value={`${formatDate(data.last_inspected, locale)} (${timeAgo(data.last_inspected, locale)})`} />
                  <KeyValue label={t("sites.kv.device")} value={data.device_id ? <Link className="text-primary hover:underline" to={`/devices/${data.device_id}`}>{data.device_id}</Link> : t("sites.kv.manualInspection")} />
                </div>
                <div className="divide-y">
                  <KeyValue label={t("sites.kv.standing")} value={isCitizen && data.verification_status !== "verified" ? t("sites.notReported") : t("sites.days", { days: data.conditions.stagnation_days })} />
                  <KeyValue label={t("sites.kv.depth")} value={`${num(data.conditions.water_depth_cm)} cm`} />
                  <KeyValue label={t("sites.kv.airTemp")} value={`${num(data.conditions.air_temp_c)} °C · ${num(data.conditions.humidity_pct)}%`} />
                  <KeyValue label={t("sites.kv.setting")} value={[data.conditions.indoor ? t("sites.indoor") : t("sites.outdoor"), data.conditions.covered ? t("sites.covered") : t("sites.uncovered"), data.conditions.shaded ? t("sites.shaded") : t("sites.sunny")].join(", ")} />
                </div>
              </div>
              <div className="rounded-lg bg-muted/60 p-3 text-sm"><b>{t("sites.waterQuality")}</b> <span className="text-muted-foreground">{data.water_quality_summary}</span></div>
              <div>
                <p className="mb-2 text-sm font-semibold">{t("sites.whyRisk")}</p>
                <RiskBreakdown risk={data.risk} />
              </div>
              <NoteForm siteId={data.id} />
              <div>
                <p className="mb-2 text-sm font-semibold">{t("sites.history")}</p>
                <ol className="relative space-y-3 border-l pl-4">
                  {data.history.map((h, i) => (
                    <li key={i} className="text-sm">
                      <span className="absolute -left-[5px] mt-1.5 size-2.5 rounded-full bg-primary" />
                      <p className="font-medium">{titleCase(h.action)} <span className="text-xs font-normal text-muted-foreground">· {formatDateTime(h.timestamp, locale)} · {h.by}</span></p>
                      {h.note && <p className="text-muted-foreground">{h.note}</p>}
                      {h.inspection && (
                        <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                          <Badge variant="info">{t(`outcome.${h.inspection.outcome}`)}</Badge>
                          <span className="text-muted-foreground">{t("ops.containersPositive")}: {num(h.inspection.containers_positive)}/{num(h.inspection.containers_checked)}</span>
                          {h.inspection.photo_url && <a href={absoluteUrl(h.inspection.photo_url)} target="_blank" rel="noreferrer" className="text-primary hover:underline">{t("ops.photo")}</a>}
                        </p>
                      )}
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
  const { t, tx, locale, num } = useTranslation();
  const isCitizen = s.source === "citizen_report";
  return (
    <Card className={cn("ds-lift cursor-pointer overflow-hidden", isCitizen && "ring-1 ring-violet-200 dark:ring-violet-900")}
      onClick={onOpen} role="button" tabIndex={0} onKeyDown={(e) => e.key === "Enter" && onOpen()} data-site-id={s.id}>
      <div className="relative">
        {s.citizen?.image_url ? (
          <img src={absoluteUrl(s.citizen.image_url)} alt="" className="aspect-[16/8] w-full bg-muted object-cover" loading="lazy" />
        ) : (
          <SiteImage category={s.category} className="aspect-[16/8] rounded-none" label={tx(`categories.${s.category}`, s.category_label)} />
        )}
        <div className="absolute left-2 top-2 flex flex-wrap gap-1"><SourceBadge source={s.source} /><OriginBadge demo={s.demo} /></div>
        <div className="absolute right-2 top-2"><RiskBadge level={s.risk.level} score={s.risk.score} /></div>
      </div>
      <div className="space-y-2 p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="line-clamp-2 font-medium [overflow-wrap:anywhere]" title={s.name}>{s.name}</p>
            <p className="flex items-center gap-1 text-xs text-muted-foreground"><MapPin className="size-3" />{s.location_name}</p>
          </div>
          <SiteStatusBadge status={s.status} />
        </div>
        <div className="flex flex-wrap gap-1.5 text-xs">
          <Badge variant="muted">{s.id}</Badge>
          {s.citizen && <Badge variant="muted" className="font-mono">{s.citizen.tracking_id}</Badge>}
          {isCitizen && <VerificationBadge status={s.verification_status} />}
          {larvaeLabel(s, t)}
          {s.species_name && <Badge variant="outline"><i>{s.species_name}</i></Badge>}
          {s.device_id && <Badge variant="info"><Cpu /> {s.device_id}</Badge>}
        </div>
        <p className="text-xs text-muted-foreground">
          {isCitizen && s.citizen
            ? t("sites.reported", { ago: timeAgo(s.citizen.submitted_at, locale) })
            : t("sites.inspected", { ago: timeAgo(s.last_inspected, locale), days: num(s.conditions.stagnation_days) })}
        </p>
      </div>
    </Card>
  );
}

export default function BreedingSitesPage() {
  const { t, tx, num, locale } = useTranslation();
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");
  const [category, setCategory] = useState("all");
  const [area, setArea] = useState("all");
  const [view, setView] = useState<"grid" | "table">("grid");
  const [registerOpen, setRegisterOpen] = useState(false);
  const risk = params.get("risk") ?? "all";
  const source = params.get("source") ?? "all";
  const openId = params.get("site");
  const setParam = (k: string, v: string | null) => {
    const next = new URLSearchParams(params);
    if (v && v !== "all") next.set(k, v); else next.delete(k);
    setParams(next, { replace: true });
  };

  const { data: meta } = useLocations();
  const { data: cats } = useSiteCategories();
  const { data, isLoading, error, refetch } = useSites({ q, status, category, area, risk, source });

  return (
    <>
      <PageHeader
        title={t("sites.title")}
        description={t("sites.description")}
        actions={<Button onClick={() => setRegisterOpen(true)}><Plus /> {t("sites.register")}</Button>}
      />

      {data && (
        <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-4">
          {RISK_ORDER.map((k) => (
            <button key={k} onClick={() => setParam("risk", risk === k ? null : k)}
              className={cn("flex cursor-pointer items-center justify-between rounded-lg border bg-card p-3 text-left transition-colors hover:bg-muted/50", risk === k && "ring-2 ring-primary/30")}>
              <span className="flex items-center gap-2 text-sm"><span className="size-3 shrink-0 rounded-full" style={{ background: RISK_COLORS[k] }} />{t("risk.levelRisk", { level: t(`risk.${k}`) })}</span>
              <span className="text-lg font-semibold">{num(data.by_risk[k] ?? 0)}</span>
            </button>
          ))}
        </div>
      )}

      <Card className="mb-5 p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-[minmax(0,1.5fr)_repeat(5,minmax(0,1fr))_auto]">
          <div className="relative sm:col-span-2 xl:col-span-1">
            <Search className="absolute left-3 top-2.5 size-4 text-muted-foreground" />
            <Input className="pl-9" placeholder={t("sites.searchPh")} value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <Select ariaLabel={t("sites.th.source")} value={source} onValueChange={(v) => setParam("source", v)}
            options={[{ value: "all", label: t("sites.allSources") }, ...SOURCES.map((s) => ({ value: s, label: t(`source.${s}` as TKey) }))]} />
          <Select ariaLabel={t("sites.th.status")} value={status} onValueChange={setStatus}
            options={[{ value: "all", label: t("sites.allStatuses") }, ...STATUSES.map((s) => ({ value: s, label: tx(`siteStatus.${s}`, titleCase(s)) }))]} />
          <Select ariaLabel={t("sites.th.type")} value={category} onValueChange={setCategory}
            options={[{ value: "all", label: t("sites.allTypes") }, ...(cats ?? []).map((c) => ({ value: c.key, label: tx(`categories.${c.key}`, c.label) }))]} />
          <Select ariaLabel={t("sites.th.risk")} value={risk} onValueChange={(v) => setParam("risk", v)}
            options={[{ value: "all", label: t("sites.allRisk") }, ...RISK_ORDER.map((r) => ({ value: r, label: t(`risk.${r}`) }))]} />
          <Select ariaLabel={t("sites.th.location")} value={area} onValueChange={setArea}
            options={[{ value: "all", label: t("sites.allAreas") }, ...(meta?.areas ?? []).map((a) => ({ value: a, label: tx(`areas.${a}`, a) }))]} />
          <div className="flex gap-1">
            <Button variant={view === "grid" ? "secondary" : "ghost"} size="icon" aria-label={t("sites.gridView")} onClick={() => setView("grid")}><LayoutGrid /></Button>
            <Button variant={view === "table" ? "secondary" : "ghost"} size="icon" aria-label={t("sites.tableView")} onClick={() => setView("table")}><List /></Button>
          </div>
        </div>
      </Card>

      {error ? <ErrorState error={error} onRetry={refetch} /> : isLoading || !data ? <GridSkeleton className="h-64" /> : data.items.length === 0 ? (
        <EmptyState title={t("sites.emptyTitle")} description={t("sites.emptyDesc")} action={<Button size="sm" onClick={() => setRegisterOpen(true)}><Plus /> {t("sites.register")}</Button>} />
      ) : view === "grid" ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {data.items.map((s) => <SiteCard key={s.id} s={s} onOpen={() => setParam("site", s.id)} />)}
        </div>
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full min-w-[1000px] text-sm">
            <thead className="bg-muted/50 text-left text-xs text-muted-foreground">
              <tr>
                <th className="px-4 py-2.5">{t("sites.th.site")}</th><th>{t("sites.th.location")}</th><th>{t("sites.th.type")}</th><th>{t("sites.th.source")}</th>
                <th>{t("sites.th.larvae")}</th><th>{t("sites.th.species")}</th><th>{t("sites.th.status")}</th><th>{t("sites.th.risk")}</th><th>{t("sites.th.lastInspected")}</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((s) => (
                <tr key={s.id} className="cursor-pointer border-t hover:bg-muted/40" onClick={() => setParam("site", s.id)}>
                  <td className="px-4 py-2.5"><p className="font-medium">{s.name}</p><p className="text-xs text-muted-foreground">{s.id}{s.citizen && ` · ${s.citizen.tracking_id}`}</p></td>
                  <td>{s.location_name}<p className="text-xs text-muted-foreground">{tx(`areas.${s.area}`, s.area)}</p></td>
                  <td>{tx(`categories.${s.category}`, s.category_label)}</td>
                  <td><div className="flex flex-wrap items-center gap-1"><SourceBadge source={s.source} /><OriginBadge demo={s.demo} /></div></td>
                  <td>{s.larvae_detected ? <Badge variant={s.source === "citizen_report" && s.verification_status !== "verified" ? "warning" : "danger"}>{num(s.larva_count)}</Badge> : <Badge variant="muted">{t("common.none")}</Badge>}</td>
                  <td className="italic">{s.species_name ?? "—"}</td>
                  <td><SiteStatusBadge status={s.status} /></td>
                  <td><RiskBadge level={s.risk.level} score={s.risk.score} /></td>
                  <td className="text-xs">{formatDate(s.last_inspected, locale)}</td>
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
