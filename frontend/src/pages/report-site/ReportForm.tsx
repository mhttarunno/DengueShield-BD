import { zodResolver } from "@hookform/resolvers/zod";
import { AlertTriangle, Camera, Check, ImagePlus, Loader2, LocateFixed, Lock, MapPin, Send, Trash2, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useMemo, useRef, useState, type DragEvent } from "react";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import { Notice } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/overlays";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, Input, Label, Progress, Textarea } from "@/components/ui/primitives";
import { useCitizenReport, useLocations } from "@/hooks/queries";
import { errorMessage } from "@/lib/api";
import { formatBytes } from "@/lib/format";
import { useTranslation, type TKey } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { CitizenReportResponse } from "@/types";
import { BD_BOUNDS, CITIZEN_CATEGORIES, MAX_PHOTO_MB, PHOTO_TYPES } from "./shared";

type Gps =
  | { state: "idle" }
  | { state: "locating" }
  | { state: "ok"; lat: number; lng: number; accuracy: number }
  | { state: "error"; reason: "denied" | "unavailable" | "unsupported" | "outside" | "timeout" };

const GPS_ERROR: Record<Extract<Gps, { state: "error" }>["reason"], TKey> = {
  denied: "citizen.location.gpsDenied",
  unavailable: "citizen.location.gpsUnavailable",
  unsupported: "citizen.location.gpsUnsupported",
  outside: "citizen.location.gpsOutside",
  timeout: "citizen.location.gpsTimeout",
};

const PHONE_RE = /^(?:\+?88)?01[3-9]\d{8}$/;

function Step({ n, title, hint, optional, children }: { n: number; title: string; hint?: string; optional?: boolean; children: React.ReactNode }) {
  const { t, num } = useTranslation();
  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-start gap-3">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground" aria-hidden>{num(n)}</span>
          <div className="min-w-0">
            <CardTitle className="flex flex-wrap items-center gap-2 text-base">
              <span className="sr-only">{t("citizen.step", { n })}: </span>{title}
              {optional && <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-normal text-muted-foreground">{t("common.optional")}</span>}
            </CardTitle>
            {hint && <CardDescription className="mt-0.5">{hint}</CardDescription>}
          </div>
        </div>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p role="alert" className="mt-1 flex items-center gap-1 text-xs text-red-600 dark:text-red-400"><AlertTriangle className="size-3" />{message}</p>;
}

export function ReportForm({ onSubmitted }: { onSubmitted: (r: CitizenReportResponse) => void }) {
  const { t, digits, lang } = useTranslation();
  const { data: meta } = useLocations();
  const submitMutation = useCitizenReport();
  const submitting = useRef(false);
  const [progress, setProgress] = useState(0);

  // ---- photo (kept outside the form; optional) ----
  const [file, setFile] = useState<File | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);
  const preview = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  const pickPhoto = (f?: File | null) => {
    if (!f) return;
    const ext = "." + (f.name.split(".").pop() ?? "").toLowerCase();
    const okType = PHOTO_TYPES[f.type]?.includes(ext) || (!f.type && Object.values(PHOTO_TYPES).some((e) => e.includes(ext)));
    if (!okType) {
      setPhotoError(t("citizen.photo.badType"));
      return;
    }
    if (f.size > MAX_PHOTO_MB * 1024 * 1024) {
      setPhotoError(t("citizen.photo.tooBig", { size: formatBytes(f.size), mb: MAX_PHOTO_MB }));
      return;
    }
    setPhotoError(null);
    setFile(f);
  };
  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragging(false);
    pickPhoto(e.dataTransfer.files?.[0]);
  };

  // ---- form ----
  const schema = useMemo(() => z.object({
    category: z.string().min(1, t("citizen.category.error")),
    location_id: z.string(),
    lat: z.number().nullable(),
    lng: z.number().nullable(),
    accuracy_m: z.number().nullable(),
    area_description: z.string().trim().max(160, t("citizen.details.tooLong")),
    landmark: z.string().trim().max(120, t("citizen.details.tooLong")),
    description: z.string().trim().max(1000, t("citizen.details.tooLong")),
    reporter_name: z.string().trim().max(80, t("citizen.details.tooLong")),
    reporter_phone: z.string().trim().refine((v) => !v || PHONE_RE.test(v.replace(/[\s-]/g, "")), t("citizen.details.phoneError")),
  }).superRefine((v, ctx) => {
    if (v.lat === null && !v.location_id) ctx.addIssue({ code: "custom", path: ["location_id"], message: t("citizen.location.error") });
    if (v.lat !== null && v.area_description.length < 2) ctx.addIssue({ code: "custom", path: ["area_description"], message: t("citizen.location.areaRequired") });
  }), [t]);
  type FormValues = z.infer<typeof schema>;

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { category: "", location_id: "", lat: null, lng: null, accuracy_m: null, area_description: "", landmark: "", description: "", reporter_name: "", reporter_phone: "" },
  });
  const e = form.formState.errors;
  const category = form.watch("category");

  // Re-validate already-shown errors when the language changes, so messages switch language too.
  useEffect(() => {
    if (form.formState.isSubmitted) void form.trigger();
  }, [lang]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---- GPS ----
  const [gps, setGps] = useState<Gps>({ state: "idle" });
  const locate = () => {
    if (!("geolocation" in navigator)) {
      setGps({ state: "error", reason: "unsupported" });
      return;
    }
    setGps({ state: "locating" });
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude: lat, longitude: lng, accuracy } = pos.coords;
        if (lat < BD_BOUNDS.latMin || lat > BD_BOUNDS.latMax || lng < BD_BOUNDS.lngMin || lng > BD_BOUNDS.lngMax) {
          setGps({ state: "error", reason: "outside" });
          return;
        }
        setGps({ state: "ok", lat, lng, accuracy });
        form.setValue("lat", lat);
        form.setValue("lng", lng);
        form.setValue("accuracy_m", Math.round(accuracy));
        form.clearErrors("location_id");
      },
      (err) => setGps({ state: "error", reason: err.code === err.PERMISSION_DENIED ? "denied" : err.code === err.TIMEOUT ? "timeout" : "unavailable" }),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 },
    );
  };
  const clearGps = () => {
    setGps({ state: "idle" });
    form.setValue("lat", null);
    form.setValue("lng", null);
    form.setValue("accuracy_m", null);
  };

  const submit = form.handleSubmit(async (v) => {
    if (submitting.current) return; // guard against double taps / duplicate submissions
    submitting.current = true;
    setProgress(0);
    try {
      const result = await submitMutation.mutateAsync({
        input: {
          category: v.category, location_id: v.location_id || null, lat: v.lat, lng: v.lng, accuracy_m: v.accuracy_m,
          area_description: v.area_description, landmark: v.landmark, description: v.description,
          reporter_name: v.reporter_name, reporter_phone: v.reporter_phone.replace(/[\s-]/g, ""), image: file,
        },
        onProgress: setProgress,
      });
      onSubmitted(result);
    } catch {
      // Error is shown below; every field keeps its value so the citizen can retry.
    } finally {
      submitting.current = false;
    }
  });

  const pending = submitMutation.isPending;
  const locationOptions = (meta?.locations ?? []).map((l) => ({ value: l.id, label: `${l.name} · ${t(`areas.${l.area}` as TKey)}` }));

  return (
    <form onSubmit={submit} noValidate className="space-y-4" aria-busy={pending}>
      {/* A. Photo */}
      <Step n={1} title={t("citizen.photo.title")} hint={t("citizen.photo.hint", { mb: MAX_PHOTO_MB })} optional>
        <input ref={cameraRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={(ev) => { pickPhoto(ev.target.files?.[0]); ev.target.value = ""; }} />
        <input ref={galleryRef} type="file" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" className="hidden" onChange={(ev) => { pickPhoto(ev.target.files?.[0]); ev.target.value = ""; }} />
        <AnimatePresence mode="wait">
          {file && preview ? (
            <motion.div key="preview" initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="overflow-hidden rounded-xl border">
              <img src={preview} alt={t("citizen.photo.preview")} className="max-h-72 w-full bg-muted object-contain" />
              <div className="flex flex-wrap items-center justify-between gap-2 border-t bg-muted/40 px-3 py-2 text-xs">
                <span className="min-w-0 truncate text-muted-foreground">{file.name} · {formatBytes(file.size)}</span>
                <div className="flex gap-1.5">
                  <Button type="button" variant="outline" size="sm" onClick={() => galleryRef.current?.click()} disabled={pending}><ImagePlus /> {t("citizen.photo.replace")}</Button>
                  <Button type="button" variant="ghost" size="sm" onClick={() => setFile(null)} disabled={pending} aria-label={t("citizen.photo.remove")}><Trash2 /> <span className="hidden sm:inline">{t("citizen.photo.remove")}</span></Button>
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.div key="drop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onDragOver={(ev) => { ev.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={onDrop}
              className={cn("flex flex-col items-center gap-3 rounded-xl border-2 border-dashed p-5 text-center transition-colors", dragging ? "border-primary bg-accent/60" : "border-border")}>
              <span className="hidden text-sm text-muted-foreground sm:block">{t("citizen.photo.drop")} · {t("citizen.photo.or")}</span>
              <div className="grid grid-cols-1 w-full gap-2 sm:w-auto sm:grid-cols-2">
                <Button type="button" onClick={() => cameraRef.current?.click()} className="h-11"><Camera /> {t("citizen.photo.camera")}</Button>
                <Button type="button" variant="outline" onClick={() => galleryRef.current?.click()} className="h-11"><ImagePlus /> {t("citizen.photo.browse")}</Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        <FieldError message={photoError ?? undefined} />
      </Step>

      {/* B. Category */}
      <Step n={2} title={t("citizen.category.title")} hint={t("citizen.category.hint")}>
        <div role="radiogroup" aria-label={t("citizen.category.title")} aria-invalid={!!e.category} className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
          {CITIZEN_CATEGORIES.map(({ key, icon: Icon }) => {
            const selected = category === key;
            return (
              <button key={key} type="button" role="radio" aria-checked={selected}
                onClick={() => form.setValue("category", key, { shouldValidate: form.formState.isSubmitted })}
                className={cn(
                  "relative flex min-h-[84px] cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border p-2.5 text-center text-sm transition-all",
                  selected ? "border-primary bg-accent font-medium text-accent-foreground ring-2 ring-primary/30" : "hover:border-primary/40 hover:bg-muted/50",
                )}>
                {selected && <Check className="absolute right-1.5 top-1.5 size-3.5 text-primary" />}
                <Icon className={cn("size-6", selected ? "text-primary" : "text-muted-foreground")} />
                <span className="max-w-full leading-tight [overflow-wrap:anywhere] hyphens-auto">{t(`citizen.cat.${key}`)}</span>
              </button>
            );
          })}
        </div>
        <FieldError message={e.category?.message} />
      </Step>

      {/* C. Location */}
      <Step n={3} title={t("citizen.location.title")}>
        <div className="space-y-3">
          {gps.state === "ok" ? (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-sm text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200">
              <span className="flex min-w-0 items-center gap-2">
                <LocateFixed className="size-4 shrink-0" />
                <span className="min-w-0">
                  <b className="block">{t("citizen.location.gpsOk", { acc: Math.round(gps.accuracy) })}</b>
                  <span className="text-xs">{t("citizen.location.coords", { lat: digits(gps.lat.toFixed(5)), lng: digits(gps.lng.toFixed(5)) })}</span>
                </span>
              </span>
              <Button type="button" variant="ghost" size="sm" onClick={clearGps}><X /> {t("citizen.location.gpsClear")}</Button>
            </div>
          ) : (
            <Button type="button" variant="outline" className="h-11 w-full" onClick={locate} disabled={gps.state === "locating" || pending}>
              {gps.state === "locating" ? <><Loader2 className="animate-spin" /> {t("citizen.location.locating")}</> : <><LocateFixed /> {t("citizen.location.useGps")}</>}
            </Button>
          )}
          {gps.state === "error" && <Notice tone="amber" icon={<MapPin />}>{t(GPS_ERROR[gps.reason])}</Notice>}

          <div className="flex items-center gap-3 text-xs text-muted-foreground"><span className="h-px flex-1 bg-border" />{t("citizen.location.or")}<span className="h-px flex-1 bg-border" /></div>

          <div>
            <Label className="mb-1.5 block">{t("citizen.location.select")}</Label>
            <Controller control={form.control} name="location_id" render={({ field }) => (
              <Select ariaLabel={t("citizen.location.select")} value={field.value} onValueChange={(v) => { field.onChange(v); form.clearErrors("location_id"); }}
                placeholder={t("citizen.location.select")} options={locationOptions} className="h-11" disabled={pending} />
            )} />
            <FieldError message={e.location_id?.message} />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="cr-area" className="mb-1.5 block">
                {t("citizen.location.area")} {gps.state !== "ok" && <span className="font-normal text-muted-foreground">({t("common.optional")})</span>}
              </Label>
              <Input id="cr-area" className="h-11" placeholder={t("citizen.location.areaPh")} {...form.register("area_description")} aria-invalid={!!e.area_description} />
              <FieldError message={e.area_description?.message} />
            </div>
            <div>
              <Label htmlFor="cr-landmark" className="mb-1.5 block">{t("citizen.location.landmark")} <span className="font-normal text-muted-foreground">({t("common.optional")})</span></Label>
              <Input id="cr-landmark" className="h-11" placeholder={t("citizen.location.landmarkPh")} {...form.register("landmark")} aria-invalid={!!e.landmark} />
              <FieldError message={e.landmark?.message} />
            </div>
          </div>
        </div>
      </Step>

      {/* D. Optional details */}
      <Step n={4} title={t("citizen.details.title")} optional>
        <div className="space-y-3">
          <div>
            <Label htmlFor="cr-desc" className="mb-1.5 block">{t("citizen.details.description")}</Label>
            <Textarea id="cr-desc" rows={3} placeholder={t("citizen.details.descriptionPh")} {...form.register("description")} aria-invalid={!!e.description} />
            <FieldError message={e.description?.message} />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="cr-name" className="mb-1.5 block">{t("citizen.details.name")}</Label>
              <Input id="cr-name" className="h-11" autoComplete="name" {...form.register("reporter_name")} aria-invalid={!!e.reporter_name} />
              <FieldError message={e.reporter_name?.message} />
            </div>
            <div>
              <Label htmlFor="cr-phone" className="mb-1.5 block">{t("citizen.details.phone")}</Label>
              <Input id="cr-phone" className="h-11" type="tel" inputMode="tel" autoComplete="tel" placeholder={t("citizen.details.phonePh")}
                {...form.register("reporter_phone")} aria-invalid={!!e.reporter_phone} />
              <FieldError message={e.reporter_phone?.message} />
            </div>
          </div>
          <p className="flex items-start gap-2 rounded-lg bg-muted/60 p-3 text-xs text-muted-foreground"><Lock className="mt-0.5 size-3.5 shrink-0 text-primary" />{t("citizen.details.privacy")}</p>
        </div>
      </Step>

      {/* E. Submit */}
      <div className="sticky bottom-0 z-10 -mx-1 space-y-3 rounded-xl border bg-card/95 p-3 shadow-lg backdrop-blur md:static md:mx-0 md:border-0 md:bg-transparent md:p-0 md:shadow-none">
        {submitMutation.isError && (
          <Notice tone="red" icon={<AlertTriangle />}>
            <b>{t("citizen.failed")}</b>
            <p>{errorMessage(submitMutation.error)}</p>
            <p className="text-xs opacity-80">{t("citizen.failedHint")}</p>
          </Notice>
        )}
        {form.formState.submitCount > 0 && Object.keys(e).length > 0 && <p className="text-center text-xs text-red-600 dark:text-red-400">{t("citizen.fixErrors")}</p>}
        {pending && file && (
          <div className="space-y-1">
            <p className="text-xs text-muted-foreground">{t("citizen.analysing")}</p>
            <Progress value={progress} />
          </div>
        )}
        <Button type="submit" size="lg" className="h-12 w-full text-base" disabled={pending}>
          {pending ? <><Loader2 className="animate-spin" /> {t("citizen.submitting")}</> : <><Send /> {t("citizen.submit")}</>}
        </Button>
        <p className="sr-only" aria-live="polite">{pending ? t("citizen.submitting") : ""}</p>
      </div>
    </form>
  );
}
