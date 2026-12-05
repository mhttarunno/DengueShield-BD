import { Bug, CheckCircle2, Clock, Download, FlaskConical, Lightbulb, MapPin, RotateCcw, ScanSearch } from "lucide-react";
import { motion } from "motion/react";
import { RiskBreakdown } from "@/components/shared/RiskBreakdown";
import { KeyValue, Notice } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle, Progress } from "@/components/ui/primitives";
import { formatBytes, formatDateTime } from "@/lib/format";
import { titleCase } from "@/lib/utils";
import type { AnalysisResult } from "@/types";
import { AnnotatedImage } from "./AnnotatedImage";
import { SpeciesCard } from "./SpeciesCard";

const TYPE_LABEL = { larvae: "Mosquito Larvae Detection", species: "Mosquito Species Identification", container: "Breeding Container & Water Source Detection", combined: "Combined Analysis" };

export function AnalysisResultView({ result, imageSrc, onDownload, onReset, downloading }: {
  result: AnalysisResult; imageSrc: string; onDownload?: () => void; onReset?: () => void; downloading?: boolean;
}) {
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <Notice tone="amber" icon={<FlaskConical />}>
        <b>Simulated demonstration result.</b> {result.engine.note} Engine: {result.engine.provider} v{result.engine.version}.
      </Notice>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm text-muted-foreground">Analysis report {result.id}</p>
          <h3 className="text-xl font-semibold">{TYPE_LABEL[result.analysis_type]}</h3>
        </div>
        <div className="flex flex-wrap gap-2">
          {onDownload && <Button variant="outline" onClick={onDownload} disabled={downloading}><Download /> {downloading ? "Preparing…" : "Download report (PDF)"}</Button>}
          {onReset && <Button onClick={onReset}><RotateCcw /> Analyze another image</Button>}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.2fr_1fr]">
        <Card>
          <CardHeader><CardTitle>Original & annotated image</CardTitle><CardDescription>{result.filename} · {formatBytes(result.size_bytes)}</CardDescription></CardHeader>
          <CardContent>
            <AnnotatedImage src={imageSrc} alt={result.filename} larvae={result.larvae?.boxes ?? []} objects={(result.objects ?? []).map((o) => o.box)} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Summary</CardTitle><CardDescription>{result.summary}</CardDescription></CardHeader>
          <CardContent className="divide-y">
            <KeyValue label="Analysis type" value={TYPE_LABEL[result.analysis_type]} />
            <KeyValue label="Detection status" value={result.larvae ? (result.larvae.detected ? <Badge variant="danger"><Bug /> Larvae detected</Badge> : <Badge variant="success"><CheckCircle2 /> No larvae</Badge>) : "—"} />
            <KeyValue label="Estimated larva count" value={result.larvae ? result.larvae.count : "—"} />
            <KeyValue label="Predicted species" value={result.species ? <i>{result.species.top.name}</i> : "—"} />
            <KeyValue label="Detected objects" value={result.objects?.length ? result.objects.map((o) => o.label).join(", ") : "—"} />
            <KeyValue label="Breeding-site classification" value={result.breeding_site_classification} />
            <KeyValue label="Location" value={result.location_name ? <span className="inline-flex items-center gap-1"><MapPin className="size-3.5" />{result.location_name}</span> : "Not specified"} />
            <KeyValue label="Analysed at" value={<span className="inline-flex items-center gap-1"><Clock className="size-3.5" />{formatDateTime(result.created_at)}</span>} />
            <KeyValue label="Processing time" value={`${result.processing_ms} ms (simulated)`} />
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        {result.larvae && (
          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2"><Bug className="size-4 text-amber-600" /> Larvae Detection</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <p className="text-3xl font-semibold">{result.larvae.detected ? result.larvae.count : 0}<span className="ml-1 text-sm font-normal text-muted-foreground">larvae estimated</span></p>
              <div>
                <div className="flex justify-between text-xs"><span className="text-muted-foreground">Confidence</span><span>{Math.round(result.larvae.confidence * 100)}%</span></div>
                <Progress value={result.larvae.confidence * 100} className="mt-1" />
              </div>
              <p className="text-xs text-muted-foreground">{result.larvae.stage_note}</p>
            </CardContent>
          </Card>
        )}
        {result.species && (
          <Card className={result.larvae ? "xl:col-span-2" : "xl:col-span-3"}>
            <CardHeader><CardTitle className="flex items-center gap-2"><ScanSearch className="size-4 text-primary" /> Species Identification</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <div className="flex flex-wrap gap-2">
                {result.species.candidates.map((c) => (
                  <Badge key={c.key} variant={c.key === result.species!.top.key ? "default" : "muted"}>{c.name} · {Math.round(c.confidence * 100)}%</Badge>
                ))}
              </div>
              <SpeciesCard species={result.species.top} confidence={result.species.confidence} className="shadow-none" />
            </CardContent>
          </Card>
        )}
      </div>

      {result.objects && result.objects.length > 0 && (
        <Card>
          <CardHeader><CardTitle>Breeding Containers & Water Sources</CardTitle><CardDescription>Objects the vision placeholder reported</CardDescription></CardHeader>
          <CardContent className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead className="text-left text-xs text-muted-foreground">
                <tr className="border-b"><th className="py-2">Object</th><th>Confidence</th><th>Standing water</th><th>Larvae</th><th>Suitability</th><th>Recommended action</th></tr>
              </thead>
              <tbody>
                {result.objects.map((o, i) => (
                  <tr key={i} className="border-b last:border-0">
                    <td className="py-2.5 font-medium">{o.label}</td>
                    <td>{Math.round(o.confidence * 100)}%</td>
                    <td>{o.standing_water ? <Badge variant="warning">Yes</Badge> : <Badge variant="muted">No</Badge>}</td>
                    <td>{o.larvae_detected ? <Badge variant="danger">Yes</Badge> : <Badge variant="muted">No</Badge>}</td>
                    <td><Badge variant={o.suitability === "high" ? "danger" : o.suitability === "moderate" ? "warning" : "success"}>{titleCase(o.suitability)}</Badge></td>
                    <td className="text-xs text-muted-foreground">{o.recommended_action}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Risk Assessment</CardTitle><CardDescription>Transparent placeholder scoring</CardDescription></CardHeader>
          <CardContent><RiskBreakdown risk={result.risk} /></CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><Lightbulb className="size-4 text-amber-500" /> Recommended Preventive Actions</CardTitle></CardHeader>
          <CardContent>
            <ol className="space-y-2.5">
              {result.recommendations.map((r, i) => (
                <li key={r} className="flex gap-3 text-sm">
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-white">{i + 1}</span>
                  <span>{r}</span>
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>
      </div>
    </motion.div>
  );
}
