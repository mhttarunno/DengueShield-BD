import { AxiosError } from "axios";
import { Clock, Loader2, MapPin, Search, Target } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AIStatusBadge, ErrorState, Notice, RiskBadge, SiteStatusBadge, VerificationBadge } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, Input } from "@/components/ui/primitives";
import { useTrackReport } from "@/hooks/queries";
import { formatDate, timeAgo } from "@/lib/format";
import { useTranslation } from "@/lib/i18n";
import { TrackingStepper } from "./ReportResult";
import { loadRecentReports, TRACKING_RE } from "./shared";

export function TrackReport({ initialId, onTrack }: { initialId: string | null; onTrack: (id: string) => void }) {
  const { t, tx, isBn, locale } = useTranslation();
  const [input, setInput] = useState(initialId ?? "");
  const [invalid, setInvalid] = useState(false);
  const query = useTrackReport(initialId);
  const recent = loadRecentReports();

  useEffect(() => setInput(initialId ?? ""), [initialId]);

  const search = (id: string) => {
    const clean = id.trim().toUpperCase();
    if (!TRACKING_RE.test(clean)) {
      setInvalid(true);
      return;
    }
    setInvalid(false);
    onTrack(clean);
  };

  const notFound = query.error instanceof AxiosError && query.error.response?.status === 404;
  const d = query.data;

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">{t("citizen.track.title")}</CardTitle>
          <CardDescription>{t("citizen.track.desc")}</CardDescription>
        </CardHeader>
        <CardContent>
          <form className="flex flex-col gap-2 sm:flex-row" onSubmit={(e) => { e.preventDefault(); search(input); }}>
            <Input value={input} onChange={(e) => setInput(e.target.value)} placeholder={t("citizen.track.placeholder")} aria-label={t("citizen.track.placeholder")}
              className="h-11 font-mono uppercase" aria-invalid={invalid} autoCapitalize="characters" />
            <Button type="submit" className="h-11 shrink-0" disabled={query.isFetching}>
              {query.isFetching ? <Loader2 className="animate-spin" /> : <Search />} {t("citizen.track.button")}
            </Button>
          </form>
          {invalid && <p role="alert" className="mt-1.5 text-xs text-red-600 dark:text-red-400">{t("citizen.track.invalid")}</p>}
          {recent.length > 0 && (
            <div className="mt-3">
              <p className="mb-1.5 text-xs text-muted-foreground">{t("citizen.track.recent")}</p>
              <div className="flex flex-wrap gap-1.5">
                {recent.map((r) => (
                  <button key={r.tracking_id} type="button" onClick={() => search(r.tracking_id)}
                    className="cursor-pointer rounded-full border bg-card px-3 py-1 text-xs hover:border-primary hover:bg-accent">
                    <span className="font-mono font-semibold">{r.tracking_id}</span>
                    <span className="text-muted-foreground"> · {tx(`citizen.cat.${r.category}`, r.category)} · {formatDate(r.submitted_at, locale)}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {notFound && <Notice tone="amber">{t("citizen.track.notFound")}</Notice>}
      {query.isError && !notFound && <ErrorState error={query.error} onRetry={() => query.refetch()} />}

      {d && (
        <Card data-testid="track-result">
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <CardTitle className="font-mono text-lg">{d.tracking_id}</CardTitle>
                <CardDescription className="mt-0.5 flex flex-wrap items-center gap-1">
                  {tx(`citizen.cat.${d.category}`, isBn ? d.category_label_bn : d.category_label)} · <MapPin className="size-3.5" /> {d.location_name}, {tx(`areas.${d.area}`, d.area)}
                </CardDescription>
              </div>
              <VerificationBadge status={d.verification_status} />
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <TrackingStepper steps={d.steps} />
            <div className="flex flex-wrap gap-2 text-sm">
              <span className="inline-flex items-center gap-1.5">{t("citizen.track.status")}: <SiteStatusBadge status={d.site_status} /></span>
              <RiskBadge level={d.risk_level} />
              <AIStatusBadge status={d.ai_status} />
            </div>
            {d.latest_update && (
              <div className="rounded-lg bg-muted/50 p-3 text-sm">
                <p className="text-xs text-muted-foreground">{t("citizen.track.lastUpdate")}</p>
                <p>{d.latest_update}</p>
              </div>
            )}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="flex items-center gap-1 text-xs text-muted-foreground"><Clock className="size-3.5" />{t("citizen.track.updated", { when: timeAgo(d.last_updated, locale) })}</p>
              <Button asChild variant="outline" size="sm"><Link to={`/breeding-sites?site=${d.site_id}`}><Target /> {t("citizen.result.viewSite")}</Link></Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
