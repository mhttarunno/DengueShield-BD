import { ShieldAlert, ShieldCheck } from "lucide-react";
import { MosquitoIllustration } from "@/components/shared/illustrations";
import { Badge, Card, Progress } from "@/components/ui/primitives";
import { useTranslation } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { SpeciesInfo } from "@/types";

export function SpeciesCard({ species, confidence, className }: { species: SpeciesInfo; confidence?: number; className?: string }) {
  const { t } = useTranslation();
  return (
    <Card className={cn("overflow-hidden", className)}>
      <div className="grid grid-cols-1 gap-0 sm:grid-cols-[140px_1fr]">
        <div className="aspect-square bg-muted sm:aspect-auto">
          <MosquitoIllustration species={species.key} color={species.color} />
        </div>
        <div className="space-y-2.5 p-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="font-semibold italic">{species.name}</p>
              <p className="text-xs text-muted-foreground">{species.common_name} · <i>{species.scientific_name}</i></p>
            </div>
            <Badge variant={species.dengue_vector ? "danger" : species.key === "unknown" ? "muted" : "info"}>
              {species.dengue_vector ? <ShieldAlert /> : <ShieldCheck />} {species.vector_role}
            </Badge>
          </div>
          {confidence !== undefined && (
            <div>
              <div className="flex justify-between text-xs"><span className="text-muted-foreground">{t("species.simConfidence")}</span><span className="font-medium">{Math.round(confidence * 100)}%</span></div>
              <Progress value={confidence * 100} className="mt-1 h-1.5" />
            </div>
          )}
          <ul className="list-disc space-y-0.5 pl-4 text-xs text-muted-foreground">
            {species.characteristics.map((c) => <li key={c}>{c}</li>)}
          </ul>
          <p className="text-xs"><b>{t("species.relevance")}</b> <span className="text-muted-foreground">{species.public_health}</span></p>
          <div className="rounded-md bg-accent/60 p-2.5 text-xs">
            <p className="mb-1 font-semibold text-accent-foreground">{t("species.action")}</p>
            <ul className="list-disc space-y-0.5 pl-4 text-muted-foreground">{species.actions.map((a) => <li key={a}>{a}</li>)}</ul>
          </div>
        </div>
      </div>
    </Card>
  );
}
