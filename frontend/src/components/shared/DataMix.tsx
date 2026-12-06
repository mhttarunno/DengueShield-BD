import { Database } from "lucide-react";
import { Tooltip } from "@/components/ui/overlays";
import { useHealth } from "@/hooks/queries";
import { useTranslation } from "@/lib/i18n";

const KINDS = ["breeding_sites", "devices", "alerts", "detections", "citizen_reports"] as const;

/** How many of the shown records are real (saved) and how many are demo (simulated, never saved). */
export function DataMix() {
  const { t } = useTranslation();
  const { data } = useHealth();
  const records = data?.records;
  if (!records) return null;
  const total = (key: "real" | "demo") => KINDS.reduce((n, k) => n + (records[k]?.[key] ?? 0), 0);
  const real = total("real");
  const demo = total("demo");
  const demoOn = String(data.providers?.demo_data) !== "false" && demo > 0;
  const rows = KINDS.filter((k) => records[k]).map((k) => `${k.replace("_", " ")}: ${records[k].real} / ${records[k].demo}`);
  return (
    <Tooltip content={<span className="block max-w-xs space-y-1"><b className="block">{t("common.dataMixTitle")}</b>
      <span className="block">{demoOn ? t("common.dataMixDesc") : t("common.dataMixDemoOff")}</span>
      <span className="block font-mono text-[11px] opacity-80">{rows.join(" · ")}</span></span>}>
      <span className="inline-flex cursor-help items-center gap-1.5 rounded-full border px-2 py-0.5">
        <Database className="size-3" /> {t("common.dataMix", { real, demo })}
      </span>
    </Tooltip>
  );
}
