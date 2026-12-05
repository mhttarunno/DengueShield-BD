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
import { cn } from "@/lib/utils";
import { api } from "@/services/api";
import type { AnalysisResult, AnalysisType } from "@/types";
import { useQueryClient } from "@tanstack/react-query";

const MAX_MB = 8;
const ACCEPT = { "image/jpeg": [".jpg", ".jpeg"], "image/png": [".png"], "image/webp": [".webp"] } as const;
const TYPES: { key: AnalysisType; label: string; desc: string; icon: React.ReactNode }[] = [
  { key: "larvae", label: "Mosquito Larvae Detection", desc: "Detect and count larvae in water", icon: <Bug /> },
  { key: "species", label: "Species Identification", desc: "Identify the mosquito species", icon: <Microscope /> },
  { key: "container", label: "Breeding Container Detection", desc: "Find water-holding objects", icon: <Container /> },
  { key: "combined", label: "Combined Analysis", desc: "Run all three analyses", icon: <Layers /> },
];
const STEPS = ["Validating image", "Uploading securely", "Running detection pipeline (simulated)", "Scoring risk factors", "Preparing report"];

type Stage = "idle" | "ready" | "uploading" | "analyzing" | "done";

function validate(file: File): string | null {
  const ext = "." + (file.name.split(".").pop() ?? "").toLowerCase();
  const allowed = Object.entries(ACCEPT).find(([type]) => type === file.type);
  if (!allowed) return "Unsupported file type. Please choose a JPG, JPEG, PNG or WEBP image.";
  if (!(allowed[1] as readonly string[]).includes(ext)) return `The extension ${ext} does not match the file type (${file.type}).`;
  if (file.size > MAX_MB * 1024 * 1024) return `File is too large (${formatBytes(file.size)}). Maximum size is ${MAX_MB} MB.`;
  if (file.size === 0) return "The selected file is empty.";
  return null;
}

export default function AnalyzerPage() {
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
      setError(problem);
      toast.error(problem);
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
  }, []);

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
    if (!file) return;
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
      toast.success("Simulated analysis complete");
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
        <PageHeader title="AI Image Analyzer" description="Simulated analysis report for your uploaded image." />
        <AnalysisResultView result={result} imageSrc={preview} onDownload={download} onReset={reset} downloading={downloading} />
      </>
    );
  }

  const busy = stage === "uploading" || stage === "analyzing";

  return (
    <>
      <PageHeader
        title="AI Image Analyzer"
        description="Upload a photo of standing water, larvae, a mosquito or a container. The interface is ready for real computer-vision models (YOLO, CNN, EfficientNet); for now results are simulated."
      />
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <Card>
          <CardHeader><CardTitle>1. Choose an image</CardTitle><CardDescription>JPG, JPEG, PNG or WEBP · up to {MAX_MB} MB</CardDescription></CardHeader>
          <CardContent>
            <input ref={inputRef} type="file" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => pick(e.target.files?.[0])} />
            {!preview ? (
              <div
                role="button"
                tabIndex={0}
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
                  <p className="font-medium">Drag & drop an image here</p>
                  <p className="text-sm text-muted-foreground">or <span className="font-medium text-primary underline">browse files</span></p>
                </div>
                <p className="max-w-sm text-xs text-muted-foreground">Tip: take close-up photos in good light. For larvae, photograph the water surface from above with a torch.</p>
              </div>
            ) : (
              <div onDragOver={(e) => e.preventDefault()} onDrop={onDrop}>
                <div className="relative overflow-hidden rounded-xl border bg-muted">
                  <img src={preview} alt="Selected upload preview" className="max-h-[420px] w-full object-contain" />
                  <AnimatePresence>
                    {stage === "analyzing" && (
                      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-emerald-950/40">
                        <motion.div className="absolute inset-x-0 h-1 bg-emerald-400 shadow-[0_0_24px_6px_rgba(52,211,153,0.7)]"
                          animate={{ top: ["0%", "100%", "0%"] }} transition={{ duration: 2.2, repeat: Infinity, ease: "linear" }} />
                        <div className="absolute inset-0 flex items-center justify-center">
                          <span className="flex items-center gap-2 rounded-full bg-black/60 px-4 py-2 text-sm font-medium text-white"><ScanSearch className="size-4 animate-pulse" /> Analysing…</span>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="text-sm">
                    <p className="font-medium">{file?.name}</p>
                    <p className="text-xs text-muted-foreground">{file && formatBytes(file.size)} {dims && `· ${dims}`} · {file?.type}</p>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" disabled={busy} onClick={() => inputRef.current?.click()}><RefreshCw /> Replace</Button>
                    <Button variant="outline" size="sm" disabled={busy} onClick={reset}><Trash2 /> Remove</Button>
                  </div>
                </div>
              </div>
            )}
            {error && <div className="mt-3"><Notice tone="red">{error}</Notice></div>}
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader><CardTitle>2. Select analysis type</CardTitle></CardHeader>
            <CardContent className="grid grid-cols-1 gap-2" role="radiogroup" aria-label="Analysis type">
              {TYPES.map((t) => (
                <button key={t.key} role="radio" aria-checked={type === t.key} disabled={busy} onClick={() => setType(t.key)}
                  className={cn("flex cursor-pointer items-center gap-3 rounded-lg border p-3 text-left transition-colors disabled:opacity-60",
                    type === t.key ? "border-primary bg-accent/60 ring-2 ring-primary/15" : "hover:bg-muted/50")}>
                  <span className={cn("flex size-9 items-center justify-center rounded-lg [&_svg]:size-5", type === t.key ? "bg-primary text-white" : "bg-muted text-muted-foreground")}>{t.icon}</span>
                  <span>
                    <span className="block text-sm font-medium">{t.label}</span>
                    <span className="block text-xs text-muted-foreground">{t.desc}</span>
                  </span>
                </button>
              ))}
              <div className="mt-2 space-y-1.5">
                <Label>Location (optional)</Label>
                <Select ariaLabel="Location" value={location} onValueChange={setLocation} disabled={busy}
                  options={[{ value: "none", label: "Not specified" }, ...(meta?.locations ?? []).map((l) => ({ value: l.id, label: `${l.name}, ${l.area}` }))]} />
                <p className="text-xs text-muted-foreground">If set, the result is added to the detection history for that location.</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>3. Run analysis</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              {busy ? (
                <div className="space-y-3">
                  {stage === "uploading" && <div><div className="mb-1 flex justify-between text-xs"><span>Uploading</span><span>{progress}%</span></div><Progress value={progress} /></div>}
                  <ul className="space-y-1.5">
                    {STEPS.map((s, i) => (
                      <li key={s} className={cn("flex items-center gap-2 text-sm", i > step && "text-muted-foreground/60")}>
                        {i < step ? <span className="size-4 rounded-full bg-emerald-500" /> : i === step ? <Loader2 className="size-4 animate-spin text-primary" /> : <span className="size-4 rounded-full border" />}
                        {s}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : (
                <Button size="lg" className="w-full" disabled={!file} onClick={run}><ImageUp /> Analyze image</Button>
              )}
              <p className="text-xs text-muted-foreground">
                The backend validates and temporarily stores the image, then returns <b>simulated</b> results derived from the file fingerprint. No machine-learning model is run.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}
