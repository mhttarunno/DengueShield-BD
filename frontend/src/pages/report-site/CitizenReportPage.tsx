import { Megaphone, Search } from "lucide-react";
import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { EmergencyCard, Notice, PageHeader } from "@/components/shared";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/overlays";
import { useTranslation } from "@/lib/i18n";
import type { CitizenReportResponse } from "@/types";
import { ReportForm } from "./ReportForm";
import { ReportResult } from "./ReportResult";
import { rememberReport } from "./shared";
import { TrackReport } from "./TrackReport";

export default function CitizenReportPage() {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const trackId = params.get("track");
  const tab = trackId !== null ? "track" : params.get("tab") === "track" ? "track" : "report";
  const [result, setResult] = useState<CitizenReportResponse | null>(null);
  const [formKey, setFormKey] = useState(0);

  const setTab = (v: string) => setParams(v === "track" ? { tab: "track" } : {}, { replace: true });

  const onSubmitted = (r: CitizenReportResponse) => {
    rememberReport(r);
    setResult(r);
    window.scrollTo({ top: 0, behavior: "smooth" });
    document.querySelector("main")?.scrollTo({ top: 0, behavior: "smooth" });
  };
  const another = () => {
    setResult(null);
    setFormKey((k) => k + 1);
  };

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <PageHeader title={t("citizen.title")} description={t("citizen.description")} />
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="w-full sm:w-auto">
          <TabsTrigger value="report" className="flex-1 sm:flex-none"><Megaphone className="size-4" /> {t("citizen.tabReport")}</TabsTrigger>
          <TabsTrigger value="track" className="flex-1 sm:flex-none"><Search className="size-4" /> {t("citizen.tabTrack")}</TabsTrigger>
        </TabsList>
        <div className="mt-4 grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div className="min-w-0">
            <TabsContent value="report" className="mt-0">
              {result ? <ReportResult result={result} onAnother={another} /> : <ReportForm key={formKey} onSubmitted={onSubmitted} />}
            </TabsContent>
            <TabsContent value="track" className="mt-0">
              <TrackReport initialId={trackId} onTrack={(id) => setParams({ track: id }, { replace: true })} />
            </TabsContent>
          </div>
          <aside className="space-y-4">
            <Notice tone="amber">{t("citizen.demoNote")}</Notice>
            <EmergencyCard compact />
          </aside>
        </div>
      </Tabs>
    </div>
  );
}
