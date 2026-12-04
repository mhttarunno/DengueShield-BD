import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useSettings } from "@/context/settings";
import { useTranslation } from "@/lib/i18n";
import { loadRecentReports } from "@/pages/report-site/shared";
import { useAlerts } from "./queries";

/** Shows a toast when a new (simulated) alert arrives, respecting notification preferences. */
export function useAlertNotifier() {
  const { data } = useAlerts({ limit: 5 });
  const { settings } = useSettings();
  const seen = useRef<Set<string> | null>(null);
  const navigate = useNavigate();
  const { t } = useTranslation();

  useEffect(() => {
    if (!data) return;
    if (seen.current === null) {
      seen.current = new Set(data.items.map((a) => a.id));
      return;
    }
    for (const a of data.items) {
      if (seen.current.has(a.id)) continue;
      seen.current.add(a.id);
      const allowed =
        (a.severity === "critical" && settings.notifyCritical) ||
        (a.severity === "high" && settings.notifyHigh) ||
        (a.type === "device_disconnected" && settings.notifyDevice) ||
        a.type === "citizen_report" ||
        a.severity === "moderate";
      if (!allowed || a.read) continue;
      // The citizen who just submitted already got a confirmation toast for their own report.
      if (a.type === "citizen_report" && loadRecentReports().some((r) => r.site_id === a.site_id)) continue;
      const fn = a.severity === "critical" || a.severity === "high" ? toast.warning : toast.info;
      fn(a.type === "citizen_report" ? t("notify.citizenAlert") : a.title, {
        description: a.type === "citizen_report" ? `${a.location_name} · ${a.title}` : t("notify.simulatedAlert", { location: a.location_name }),
        action: { label: t("notify.view"), onClick: () => navigate(`/alerts?focus=${a.id}`) },
      });
    }
  }, [data, settings.notifyCritical, settings.notifyHigh, settings.notifyDevice, navigate, t]);
}
