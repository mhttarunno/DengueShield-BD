import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useSettings } from "@/context/settings";
import { useAlerts } from "./queries";

/** Shows a toast when a new (simulated) alert arrives, respecting notification preferences. */
export function useAlertNotifier() {
  const { data } = useAlerts({ limit: 5 });
  const { settings } = useSettings();
  const seen = useRef<Set<string> | null>(null);
  const navigate = useNavigate();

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
        a.severity === "moderate";
      if (!allowed || a.read) continue;
      const fn = a.severity === "critical" || a.severity === "high" ? toast.warning : toast.info;
      fn(a.title, {
        description: `${a.location_name} · simulated alert`,
        action: { label: "View", onClick: () => navigate(`/alerts?focus=${a.id}`) },
      });
    }
  }, [data, settings.notifyCritical, settings.notifyHigh, settings.notifyDevice, navigate]);
}
