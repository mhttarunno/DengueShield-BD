import { Bot, Check, CheckCircle2, Copy, LayoutDashboard, Lightbulb, Lock, MapPin, MapPinned, Plus, Target } from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { AIStatusBadge, Notice, RiskBadge, VerificationBadge } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/primitives";
import { formatDateTime } from "@/lib/format";
import { useTranslation } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { CitizenReportResponse, TrackingStep } from "@/types";

/** Submitted → Under Review → Inspection → Resolved. */
export function TrackingStepper({ steps }: { steps: TrackingStep[] }) {
  const { t, locale, num } = useTranslation();
  return (
    <ol className="grid gap-3 sm:grid-cols-4 sm:gap-2" aria-label={t("citizen.result.progress")}>
      {steps.map((s, i) => (
        <li key={s.key} className="relative flex gap-3 sm:flex-col sm:items-center sm:text-center" aria-current={s.current ? "step" : undefined}>
          {i < steps.length - 1 && (
            <span aria-hidden className={cn("absolute left-[15px] top-8 h-[calc(100%-8px)] w-0.5 sm:left-[calc(50%+18px)] sm:top-[15px] sm:h-0.5 sm:w-[calc(100%-36px)]",
              steps[i + 1].reached ? "bg-primary" : "bg-border")} />
          )}
          <span className={cn("relative z-[1] flex size-8 shrink-0 items-center justify-center rounded-full border-2 text-xs font-bold",
            s.reached ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-muted-foreground",
            s.current && "ring-4 ring-primary/20")}>
            {s.reached ? <Check className="size-4" /> : num(i + 1)}
          </span>
          <span className="min-w-0 pt-1 sm:pt-0">
            <span className={cn("block text-sm", s.reached ? "font-semibold" : "text-muted-foreground")}>{t(`stage.${s.key}`)}</span>
            {s.at && <span className="block text-[11px] text-muted-foreground">{formatDateTime(s.at, locale)}</span>}
          </span>
        </li>
      ))}
    </ol>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5 border-b py-2 last:border-0 sm:flex-row sm:justify-between sm:gap-4">
      <span className="text-xs text-muted-foreground sm:text-sm">{label}</span>
      <span className="text-sm font-medium sm:text-right">{children}</span>
    </div>
  );
}

export function ReportResult({ result, onAnother }: { result: CitizenReportResponse; onAnother: () => void }) {
  const { t, tx, num, digits, isBn, locale } = useTranslation();
  const [copied, setCopied] = useState(false);
  const r = result.report;
  const ai = result.ai_analysis;
  const pctOf = (v: number | null) => (v === null ? "" : t("citizen.result.confidence", { pct: Math.round(v * 100) }));

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(result.tracking_id);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard unavailable: the ID stays visible to copy manually */
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-4" data-testid="report-result">
      <Card className="overflow-hidden border-emerald-200 dark:border-emerald-900">
        <div className="bg-gradient-to-br from-[#146C43] to-[#10B981] p-5 text-white sm:p-6">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="size-8 shrink-0" />
            <div className="min-w-0">
              <h2 className="text-lg font-bold sm:text-xl" role="status">{t("citizen.result.thanks")}</h2>
              <p className="mt-0.5 text-sm text-white/85">{formatDateTime(result.submitted_at, locale)}</p>
            </div>
          </div>
          <div className="mt-4 rounded-xl bg-white/15 p-3 backdrop-blur">
            <p className="text-xs text-white/85">{t("citizen.result.trackingId")}</p>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <span className="font-mono text-2xl font-bold tracking-wider" data-testid="tracking-id">{result.tracking_id}</span>
              <Button type="button" size="sm" variant="secondary" onClick={copy} className="h-8">
                {copied ? <><Check /> {t("common.copied")}</> : <><Copy /> {t("common.copy")}</>}
              </Button>
            </div>
            <p className="mt-1 text-xs text-white/85">{t("citizen.result.keepId")}</p>
          </div>
        </div>
        <CardContent className="space-y-4 p-5 sm:p-6">
          <TrackingStepper steps={result.steps} />
          <div>
            <Row label={t("citizen.result.category")}>{tx(`citizen.cat.${r.category}`, isBn ? r.category_label_bn : r.category_label)}</Row>
            <Row label={t("citizen.result.location")}>
              <span className="inline-flex items-center gap-1"><MapPin className="size-3.5 text-primary" />{r.location_name} · {tx(`areas.${r.area}`, r.area)}</span>
              {r.landmark && <span className="block text-xs font-normal text-muted-foreground">{r.landmark}</span>}
            </Row>
            <Row label={t("citizen.result.coords")}>
              {r.coordinates
                ? digits(`${r.coordinates.lat.toFixed(5)}, ${r.coordinates.lng.toFixed(5)}`)
                : <span className="font-normal text-muted-foreground">{t("citizen.result.approx")}</span>}
            </Row>
            <Row label={t("citizen.result.verification")}><VerificationBadge status={result.verification_status} /></Row>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex flex-wrap items-center gap-2 text-base"><Bot className="size-4 text-primary" /> {t("citizen.result.aiTitle")} <AIStatusBadge status={ai.status} /></CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-muted-foreground">{isBn ? ai.message_bn : ai.message}</p>
          {ai.status === "completed" && (
            <>
              <div className="grid gap-2 sm:grid-cols-2">
                <div className={cn("rounded-lg border p-3", ai.larvae_detected ? "border-red-200 bg-red-50 dark:border-red-900 dark:bg-red-950/40" : "bg-muted/40")}>
                  <p className="text-xs text-muted-foreground">{t("citizen.result.larvae")}</p>
                  <p className="font-semibold">{ai.larvae_detected ? t("citizen.result.larvaeYes", { count: ai.larva_count ?? 0 }) : t("citizen.result.larvaeNo")}</p>
                  {ai.larvae_confidence !== null && <p className="text-xs text-muted-foreground">{pctOf(ai.larvae_confidence)}</p>}
                </div>
                {ai.species_name && (
                  <div className="rounded-lg border bg-muted/40 p-3">
                    <p className="text-xs text-muted-foreground">{t("citizen.result.species")}</p>
                    <p className="font-semibold italic">{ai.species_name}</p>
                    <p className="text-xs text-muted-foreground">
                      {ai.dengue_vector ? t("citizen.result.vector") : t("citizen.result.notVector")}{ai.species_confidence !== null && ` · ${pctOf(ai.species_confidence)}`}
                    </p>
                  </div>
                )}
              </div>
              {ai.containers.length > 0 && (
                <div>
                  <p className="mb-1.5 text-xs text-muted-foreground">{t("citizen.result.containers")}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {ai.containers.map((c, i) => (
                      <span key={i} className="rounded-full border bg-card px-2.5 py-1 text-xs">
                        {tx(`categories.${c.category}`, c.label)} · {num(Math.round(c.confidence * 100))}%{c.standing_water && ` · ${t("citizen.result.standing")}`}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              {ai.simulated && <p className="text-[11px] text-muted-foreground">{t("citizen.result.aiSimulated")}</p>}
            </>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex flex-wrap items-center gap-2 text-base">
            <Target className="size-4 text-primary" /> {t("citizen.result.risk")} <RiskBadge level={result.preliminary_risk.level} score={result.preliminary_risk.score} />
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <Notice tone="blue">{isBn ? result.risk_note_bn : result.risk_note}</Notice>
          <div>
            <p className="mb-2 flex items-center gap-1.5 text-sm font-semibold"><Lightbulb className="size-4 text-amber-500" /> {t("citizen.result.recommendations")}</p>
            <ul className="space-y-1.5">
              {result.recommendations.map((rec, i) => (
                <li key={i} className="flex gap-2 text-sm"><CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" /><span>{isBn ? rec.bn : rec.en}</span></li>
              ))}
            </ul>
          </div>
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground"><Lock className="size-3.5" /> {t("citizen.result.privacy")}</p>
        </CardContent>
      </Card>

      <div className="grid gap-2 sm:grid-cols-2">
        <Button asChild className="h-11"><Link to={`/breeding-sites?site=${result.site_id}`}><Target /> {t("citizen.result.viewSite")}</Link></Button>
        <Button asChild variant="outline" className="h-11"><Link to={`/map?site=${result.site_id}`}><MapPinned /> {t("citizen.result.viewMap")}</Link></Button>
        <Button type="button" variant="outline" className="h-11" onClick={onAnother}><Plus /> {t("citizen.result.another")}</Button>
        <Button asChild variant="ghost" className="h-11"><Link to="/"><LayoutDashboard /> {t("citizen.result.dashboard")}</Link></Button>
      </div>
    </motion.div>
  );
}
