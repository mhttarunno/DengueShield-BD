import { Calculator } from "lucide-react";
import { useEffect, useState } from "react";
import { RiskBreakdown } from "@/components/shared/RiskBreakdown";
import { LoadingState } from "@/components/shared";
import { Select } from "@/components/ui/overlays";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, Label, Switch } from "@/components/ui/primitives";
import { useRiskModel, useRiskScore, useSiteCategories, useSpecies } from "@/hooks/queries";
import { useTranslation } from "@/lib/i18n";
import type { RiskScoreInput } from "@/types";

const DEFAULT: RiskScoreInput = {
  larvae_present: true, species: "aedes_aegypti", stagnation_days: 6, container: "tire", water_depth_cm: 4,
  air_temp_c: 30, humidity_pct: 80, rainfall_mm: 12, shaded: true, covered: false, nearby_detections: 2,
};

function Slider({ label, value, min, max, step = 1, unit, onChange }: { label: string; value: number; min: number; max: number; step?: number; unit: string; onChange: (v: number) => void }) {
  return (
    <div>
      <div className="flex justify-between text-sm"><Label>{label}</Label><span className="tabular-nums text-muted-foreground">{value} {unit}</span></div>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="mt-1.5 w-full cursor-pointer accent-[#146C43] pointer-coarse:h-11" aria-label={label} />
    </div>
  );
}

export function RiskCalculator() {
  const { t, tx } = useTranslation();
  const [input, setInput] = useState(DEFAULT);
  const [debounced, setDebounced] = useState(DEFAULT);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(input), 250);
    return () => clearTimeout(t);
  }, [input]);
  const { data } = useRiskScore(debounced);
  const { data: model } = useRiskModel();
  const { data: cats } = useSiteCategories();
  const { data: species } = useSpecies();
  const set = <K extends keyof RiskScoreInput>(k: K, v: RiskScoreInput[K]) => setInput((s) => ({ ...s, [k]: v }));

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><Calculator className="size-4 text-primary" /> {t("riskCalc.title")}</CardTitle>
        <CardDescription>
          {t("riskCalc.desc", { weights: model?.map((f) => `${tx(`riskFactors.${f.key}`, f.label)} ${f.weight}`).join(" · ") ?? "…" })}
        </CardDescription>
      </CardHeader>
      <CardContent className="grid grid-cols-1 gap-8 lg:grid-cols-2">
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>{t("riskCalc.container")}</Label>
              <Select ariaLabel={t("riskCalc.container")} value={input.container} onValueChange={(v) => set("container", v)} options={(cats ?? []).map((c) => ({ value: c.key, label: tx(`categories.${c.key}`, c.label) }))} />
            </div>
            <div className="space-y-1.5">
              <Label>{t("riskCalc.species")}</Label>
              <Select ariaLabel={t("riskCalc.species")} value={input.species ?? "none"} onValueChange={(v) => set("species", v === "none" ? null : v)}
                options={[{ value: "none", label: t("riskCalc.noSpecies") }, ...(species ?? []).map((s) => ({ value: s.key, label: s.name }))]} />
            </div>
          </div>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(9.5rem,1fr))] gap-3">
            {([["larvae_present", t("riskCalc.larvae")], ["shaded", t("riskCalc.shaded")], ["covered", t("riskCalc.covered")]] as const).map(([k, label]) => (
              <label key={k} className="flex items-center justify-between gap-2 rounded-lg border p-2.5 text-sm">
                <span className="min-w-0">{label}</span><Switch className="shrink-0" checked={input[k]} onCheckedChange={(v) => set(k, v)} />
              </label>
            ))}
          </div>
          <Slider label={t("riskCalc.stagnation")} value={input.stagnation_days} min={0} max={21} step={0.5} unit={t("riskCalc.unitDays")} onChange={(v) => set("stagnation_days", v)} />
          <Slider label={t("riskCalc.depth")} value={input.water_depth_cm} min={0} max={40} step={0.5} unit="cm" onChange={(v) => set("water_depth_cm", v)} />
          <Slider label={t("riskCalc.temp")} value={input.air_temp_c} min={10} max={42} unit="°C" onChange={(v) => set("air_temp_c", v)} />
          <Slider label={t("riskCalc.humidity")} value={input.humidity_pct} min={20} max={100} unit="%" onChange={(v) => set("humidity_pct", v)} />
          <Slider label={t("riskCalc.rainfall")} value={input.rainfall_mm} min={0} max={60} unit="mm" onChange={(v) => set("rainfall_mm", v)} />
          <Slider label={t("riskCalc.nearby")} value={input.nearby_detections} min={0} max={10} unit="" onChange={(v) => set("nearby_detections", v)} />
        </div>
        <div>{data ? <RiskBreakdown risk={data} /> : <LoadingState rows={2} />}</div>
      </CardContent>
    </Card>
  );
}
