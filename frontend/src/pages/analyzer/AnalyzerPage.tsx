import { Bug, Container, ImageUp, Layers, Loader2, Microscope, RefreshCw, ScanSearch, Trash2, UploadCloud } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useRef, useState, type DragEvent } from "react";
import { toast } from "sonner";
import { AnalysisResultView } from "@/components/detection/AnalysisResultView";
import { Notice, PageHeader } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/overlays";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, Label, Progress } from "@/components/ui/primitives";
import { useLocations } from "@/hooks/queries";
import { errorMessage } from "@/lib/api";
import { analysisToPdf } from "@/lib/export";
import { formatBytes } from "@/lib/format";
import { useTranslation, type TKey, type TVars } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { api } from "@/services/api";
import type { AnalysisResult, AnalysisType } from "@/types";
import { useQueryClient } from "@tanstack/react-query";

const MAX_MB = 8;
const ACCEPT = { "image/jpeg": [".jpg", ".jpeg"], "image/png": [".png"], "image/webp": [".webp"] } as const;
const TYPES: { key: AnalysisType; icon: React.ReactNode }[] = [
  { key: "larvae", icon: <Bug /> }, { key: "species", icon: <Microscope /> }, { key: "container", icon: <Container /> }, { key: "combined", icon: <Layers /> },
];
const STEPS: TKey[] = ["analyzer.steps.validate", "analyzer.steps.upload", "analyzer.steps.detect", "analyzer.steps.score", "analyzer.steps.report"];

type Stage = "idle" | "ready" | "uploading" | "analyzing" | "done";

/** Client-side check before upload (the backend validates again). Returns a message key, so it can be shown in either language. */
function validate(file: File): { key: TKey; vars?: TVars } | null {
  const ext = "." + (file.name.split(".").pop() ?? "").toLowerCase();
  const allowed = Object.entries(ACCEPT).find(([type]) => type === file.type);
  if (!allowed) return { key: "analyzer.errType" };
  if (!(allowed[1] as readonly string[]).includes(ext)) return { key: "analyzer.errExt", vars: { ext, type: file.type } };
  if (file.size === 0) return { key: "analyzer.errEmpty" };
  if (file.size > MAX_MB * 1024 * 1024) return { key: "analyzer.errSize", vars: { size: formatBytes(file.size), max: MAX_MB } };
  return null;
}

export default function AnalyzerPage() {
  const { t } = useTranslation();
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [dims, setDims] = useState<string | null>(null);
  const [type, setType] = useState<AnalysisType>("combined");
  const [location, setLocation] = useState("none");
  const [stage, setStage] = useState<Stage>("idle");
  const [progress, setProgress] = useState(0);
  const [step, setStep] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [dragging, setDragging] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const { data: meta } = useLocations();
  const qc = useQueryClient();

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  const pick = useCallback((f: File | undefined) => {
    if (!f) return;
    const problem = validate(f);
    if (problem) {
      const message = t(problem.key, problem.vars);
      setError(message);
      toast.error(message);
      return;
    }
    setError(null);
    setResult(null);
    setFile(f);
    const url = URL.createObjectURL(f);
    setPreview(url);
    const img = new Image();
    img.onload = () => setDims(`${img.naturalWidth} × ${img.naturalHeight}px`);
    img.src = url;
    setStage("ready");
  }, [t]);

  const reset = () => {
    setFile(null);
    setPreview(null);
    setDims(null);
    setResult(null);
    setError(null);
    setStage("idle");
    setProgress(0);
    if (inputRef.current) inputRef.current.value = "";
  };

  const run = async () => {
    if (!file || stage === "uploading" || stage === "analyzing") return; // no duplicate submissions
    setError(null);
    setStage("uploading");
    setStep(1);
    setProgress(0);
    try {
      const up = await api.uploadImage(file, setProgress);
      setStage("analyzing");
      setStep(2);
      const timer = setInterval(() => setStep((s) => Math.min(s + 1, STEPS.length - 1)), 550);
      const [res] = await Promise.all([
        api.analyze({ upload_id: up.upload_id, analysis_type: type, location_id: location === "none" ? null : location }),
        new Promise((r) => setTimeout(r, 1800)), // let users see the analysis animation
      ]);
      clearInterval(timer);
      setResult(res);
      setStage("done");
      qc.invalidateQueries({ queryKey: ["detections"] });
      toast.success(t("analyzer.done"));
    } catch (e) {
      setError(errorMessage(e));
      setStage("ready");
      toast.error(errorMessage(e));
    }
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragging(false);
    if (stage === "uploading" || stage === "analyzing") return;
    pick(e.dataTransfer.files?.[0]);
  };

  const download = async () => {
    if (!result || !preview) return;
    setDownloading(true);
    try {
      await analysisToPdf(result, preview);
    } finally {
      setDownloading(false);
    }
  };

  if (stage === "done" && result && preview) {
    return (
      <>
        <PageHeader title={t("analyzer.title")} description={t("analyzer.doneDesc")} />
        <AnalysisResultView result={result} imageSrc={preview} onDownload={download} onReset={reset} downloading={downloading} />
      </>
    );
  }

  const busy = stage === "uploading" || stage === "analyzing";

  return (
    <>
      <PageHeader
        title={t("analyzer.title")}
        description={t("analyzer.desc")}
      />
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <Card>
          <CardHeader><CardTitle>{t("analyzer.step1")}</CardTitle><CardDescription>{t("analyzer.step1Desc", { max: MAX_MB })}</CardDescription></CardHeader>
          <CardContent>
            <input ref={inputRef} type="file" aria-label={t("analyzer.step1")} accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => pick(e.target.files?.[0])} />
            {!preview ? (
              <div
                role="button"
                tabIndex={0}
                aria-label={`${t("analyzer.drop")} — ${t("analyzer.browse")}`}
                onClick={() => inputRef.current?.click()}
                onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && inputRef.current?.click()}
                onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                onDragLeave={() => setDragging(false)}
                onDrop={onDrop}
                className={cn("flex min-h-80 cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed p-8 text-center transition-colors",
                  dragging ? "border-primary bg-accent" : "hover:border-primary/50 hover:bg-muted/40")}
              >
                <motion.span animate={{ y: dragging ? -6 : 0 }} className="flex size-16 items-center justify-center rounded-2xl bg-accent text-primary">
                  <UploadCloud className="size-8" />
                </motion.span>
                <div>
                  <p className="font-medium">{t("analyzer.drop")}</p>
                  <p className="text-sm text-muted-foreground">{t("analyzer.or")} <span className="font-medium text-primary underline">{t("analyzer.browse")}</span></p>
                </div>
                <p className="max-w-sm text-xs text-muted-foreground">{t("analyzer.tip")}</p>
              </div>
            ) : (
              <div onDragOver={(e) => e.preventDefault()} onDrop={onDrop}>
                <div className="relative overflow-hidden rounded-xl border bg-muted">
                  <img src={preview} alt={t("analyzer.previewAlt")} className="max-h-[420px] w-full object-contain" />
                  <AnimatePresence>
                    {stage === "analyzing" && (
                      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-emerald-950/40">
                        <motion.div className="absolute inset-x-0 h-1 bg-emerald-400 shadow-[0_0_24px_6px_rgba(52,211,153,0.7)]"
                          animate={{ top: ["0%", "100%", "0%"] }} transition={{ duration: 2.2, repeat: Infinity, ease: "linear" }} />
                        <div className="absolute inset-0 flex items-center justify-center">
                          <span className="flex items-center gap-2 rounded-full bg-black/60 px-4 py-2 text-sm font-medium text-white"><ScanSearch className="size-4 animate-pulse" /> {t("analyzer.analysing")}</span>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="text-sm">
                    <p className="font-medium [overflow-wrap:anywhere]">{file?.name}</p>
                    <p className="text-xs text-muted-foreground">{file && formatBytes(file.size)} {dims && `· ${dims}`} · {file?.type}</p>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" disabled={busy} onClick={() => inputRef.current?.click()}><RefreshCw /> {t("analyzer.replace")}</Button>
                    <Button variant="outline" size="sm" disabled={busy} onClick={reset}><Trash2 /> {t("ui.remove")}</Button>
                  </div>
                </div>
              </div>
            )}
            {error && <div className="mt-3"><Notice tone="red">{error}</Notice></div>}
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader><CardTitle>{t("analyzer.step2")}</CardTitle></CardHeader>
            <CardContent className="grid grid-cols-1 gap-2" role="radiogroup" aria-label={t("analysis.type")}>
              {TYPES.map((o) => (
                <button key={o.key} role="radio" aria-checked={type === o.key} disabled={busy} onClick={() => setType(o.key)}
                  className={cn("flex cursor-pointer items-center gap-3 rounded-lg border p-3 text-left transition-colors disabled:opacity-60",
                    type === o.key ? "border-primary bg-accent/60 ring-2 ring-primary/15" : "hover:bg-muted/50")}>
                  <span className={cn("flex size-9 items-center justify-center rounded-lg [&_svg]:size-5", type === o.key ? "bg-primary text-white" : "bg-muted text-muted-foreground")}>{o.icon}</span>
                  <span>
                    <span className="block text-sm font-medium">{t(`analyzer.types.${o.key}`)}</span>
                    <span className="block text-xs text-muted-foreground">{t(`analyzer.types.${o.key}Desc`)}</span>
                  </span>
                </button>
              ))}
              <div className="mt-2 space-y-1.5">
                <Label>{t("ui.locationOptional")}</Label>
                <Select ariaLabel={t("ui.location")} value={location} onValueChange={setLocation} disabled={busy}
                  options={[{ value: "none", label: t("ui.notSpecified") }, ...(meta?.locations ?? []).map((l) => ({ value: l.id, label: `${l.name}, ${l.area}` }))]} />
                <p className="text-xs text-muted-foreground">{t("analyzer.locationHint")}</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>{t("analyzer.step3")}</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              {busy ? (
                <div className="space-y-3">
                  {stage === "uploading" && <div><div className="mb-1 flex justify-between text-xs"><span>{t("analyzer.uploading")}</span><span>{progress}%</span></div><Progress value={progress} /></div>}
                  <ul className="space-y-1.5">
                    {STEPS.map((s, i) => (
                      <li key={s} aria-current={i === step ? "step" : undefined} className={cn("flex items-center gap-2 text-sm", i > step && "text-muted-foreground/60")}>
                        {i < step ? <span className="size-4 rounded-full bg-emerald-500" /> : i === step ? <Loader2 className="size-4 animate-spin text-primary" /> : <span className="size-4 rounded-full border" />}
                        {t(s)}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : (
                <Button size="lg" className="w-full" disabled={!file} onClick={run}><ImageUp /> {t("analyzer.run")}</Button>
              )}
              <p className="text-xs text-muted-foreground">
                {t("analyzer.note")}
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}
