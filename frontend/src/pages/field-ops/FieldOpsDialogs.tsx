import { zodResolver } from "@hookform/resolvers/zod";
import { Camera, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import { Notice } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, Select } from "@/components/ui/overlays";
import { Input, Label, Textarea } from "@/components/ui/primitives";
import { useFieldOpsMutations, useTeams } from "@/hooks/queries";
import { errorMessage } from "@/lib/api";
import { useTranslation } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { InspectionOutcome, QueueItem } from "@/types";

export const MIN_PROOF_NOTE = 15;
const OUTCOMES: InspectionOutcome[] = ["source_removed", "larvae_treated", "no_breeding_found", "needs_follow_up"];
const CLEARING: InspectionOutcome[] = ["source_removed", "larvae_treated"];

/** Hours as "18 h" under two days, otherwise "3 d". */
export function useDuration() {
  const { t } = useTranslation();
  return (hours: number) => {
    const h = Math.abs(hours);
    return h < 48 ? t("ops.hours", { n: Math.max(0, Math.round(h)) }) : t("ops.days", { n: Math.round(h / 24) });
  };
}

export function AssignDialog({ item, onOpenChange }: { item: QueueItem | null; onOpenChange: (o: boolean) => void }) {
  const { t } = useTranslation();
  const { data: teams } = useTeams();
  const { assign } = useFieldOpsMutations();
  const [teamId, setTeamId] = useState("");
  const [officer, setOfficer] = useState("");
  useEffect(() => {
    if (item) {
      setTeamId(item.assignment.team_id);
      setOfficer(item.assignment.assignee ?? "");
    }
  }, [item]);
  const officers = teams?.find((tm) => tm.id === teamId)?.officers ?? [];

  return (
    <Dialog open={!!item} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{item && t("ops.assignTitle", { id: item.site_id })}</DialogTitle>
          <DialogDescription>{t("ops.assignDesc")}</DialogDescription>
        </DialogHeader>
        <form
          className="space-y-4 p-5"
          onSubmit={(e) => {
            e.preventDefault();
            if (!item || !teamId || assign.isPending) return;
            assign.mutate({ id: item.site_id, teamId, assignee: officer.trim() }, { onSuccess: () => onOpenChange(false) });
          }}
        >
          <div className="space-y-1.5">
            <Label>{t("ops.team")}</Label>
            <Select ariaLabel={t("ops.team")} value={teamId} onValueChange={(v) => { setTeamId(v); setOfficer(""); }}
              options={(teams ?? []).map((tm) => ({ value: tm.id, label: tm.name }))} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="officer">{t("ops.officer")}</Label>
            <Input id="officer" list="officer-options" maxLength={80} placeholder={t("ops.officerPh")} value={officer} onChange={(e) => setOfficer(e.target.value)} />
            <datalist id="officer-options">{officers.map((o) => <option key={o} value={o} />)}</datalist>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>{t("common.cancel")}</Button>
            <Button type="submit" disabled={!teamId || assign.isPending}>{assign.isPending ? t("ops.saving") : t("ops.save")}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

type T = ReturnType<typeof useTranslation>["t"];
const count = (t: T, max: number) =>
  z.number({ message: t("ops.errNumber") }).int(t("ops.errNumber")).min(0, t("ops.errNumber")).max(max, t("ops.errNumber"));
const optionalCount = (t: T, max: number) =>
  z.preprocess((v) => (v === "" || v === undefined || (typeof v === "number" && Number.isNaN(v)) ? null : v), count(t, max).nullable());

const makeSchema = (t: T, hasPhoto: boolean) =>
  z.object({
    outcome: z.enum(["source_removed", "larvae_treated", "no_breeding_found", "needs_follow_up"]),
    containers_checked: count(t, 500),
    containers_positive: count(t, 500),
    premises_checked: optionalCount(t, 200),
    premises_positive: optionalCount(t, 200),
    officer: z.string().max(80),
    note: z.string().max(500),
  }).superRefine((v, ctx) => {
    if (v.containers_positive > v.containers_checked) ctx.addIssue({ code: "custom", path: ["containers_positive"], message: t("ops.errPositive") });
    if ((v.premises_checked === null) !== (v.premises_positive === null)) ctx.addIssue({ code: "custom", path: ["premises_positive"], message: t("ops.errPremisesPair") });
    if (v.premises_checked !== null && v.premises_positive !== null && v.premises_positive > v.premises_checked)
      ctx.addIssue({ code: "custom", path: ["premises_positive"], message: t("ops.errPositive") });
    if (v.outcome === "no_breeding_found" && v.containers_positive > 0) ctx.addIssue({ code: "custom", path: ["outcome"], message: t("ops.errNoBreeding") });
    if (CLEARING.includes(v.outcome) && !hasPhoto && v.note.trim().length < MIN_PROOF_NOTE)
      ctx.addIssue({ code: "custom", path: ["note"], message: t("ops.errProof", { n: MIN_PROOF_NOTE }) });
  });
type Form = z.input<ReturnType<typeof makeSchema>>;

export function InspectionDialog({ item, onOpenChange }: { item: QueueItem | null; onOpenChange: (o: boolean) => void }) {
  const { t } = useTranslation();
  const { inspect } = useFieldOpsMutations();
  const [photo, setPhoto] = useState<File | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const schema = useMemo(() => makeSchema(t, !!photo), [t, photo]);
  const form = useForm<Form>({
    resolver: zodResolver(schema),
    defaultValues: { outcome: "source_removed", containers_checked: 1, containers_positive: 0, premises_checked: null, premises_positive: null, officer: "", note: "" },
  });
  const preview = useMemo(() => (photo ? URL.createObjectURL(photo) : null), [photo]);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);
  useEffect(() => {
    if (item) {
      form.reset({ outcome: "source_removed", containers_checked: 1, containers_positive: 0, premises_checked: null, premises_positive: null, officer: item.assignment.assignee ?? "", note: "" });
      setPhoto(null);
      setServerError(null);
    }
  }, [item, form]);
  const e = form.formState.errors;
  const outcome = form.watch("outcome");

  const submit = form.handleSubmit((raw) => {
    if (!item || inspect.isPending) return;
    const v = schema.parse(raw);
    setServerError(null);
    inspect.mutate(
      { id: item.site_id, input: { ...v, note: v.note.trim() || undefined, officer: v.officer.trim() || undefined, photo } },
      { onSuccess: () => onOpenChange(false), onError: (err) => setServerError(errorMessage(err)) },
    );
  });

  const num = (name: "containers_checked" | "containers_positive" | "premises_checked" | "premises_positive", label: string, max: number) => (
    <div className="space-y-1.5">
      <Label htmlFor={name}>{label}</Label>
      <Input id={name} type="number" inputMode="numeric" min={0} max={max} aria-invalid={!!e[name]}
        {...form.register(name, { setValueAs: (v) => (v === "" ? null : Number(v)) })} />
      {e[name] && <p className="text-xs text-red-600">{e[name]?.message}</p>}
    </div>
  );

  return (
    <Dialog open={!!item} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{item && t("ops.inspTitle", { id: item.site_id })}</DialogTitle>
          <DialogDescription>{t("ops.inspDesc")}</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="grid grid-cols-1 gap-4 overflow-y-auto p-5 sm:grid-cols-2">
          <fieldset className="space-y-2 sm:col-span-2">
            <legend className="mb-1.5 text-sm font-medium">{t("ops.outcomeLabel")}</legend>
            <Controller control={form.control} name="outcome" render={({ field }) => (
              <div role="radiogroup" aria-label={t("ops.outcomeLabel")} className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {OUTCOMES.map((o) => (
                  <button key={o} type="button" role="radio" aria-checked={field.value === o} onClick={() => field.onChange(o)}
                    className={cn("cursor-pointer rounded-lg border p-2.5 text-left text-sm transition-colors hover:bg-muted/60",
                      field.value === o && "border-primary bg-primary/5 ring-1 ring-primary")}>
                    {t(`outcome.${o}`)}
                  </button>
                ))}
              </div>
            )} />
            {e.outcome && <p className="text-xs text-red-600">{e.outcome.message}</p>}
          </fieldset>
          {num("containers_checked", t("ops.containersChecked"), 500)}
          {num("containers_positive", t("ops.containersPositive"), 500)}
          {num("premises_checked", t("ops.premisesChecked"), 200)}
          {num("premises_positive", t("ops.premisesPositive"), 200)}
          <p className="-mt-2 text-xs text-muted-foreground sm:col-span-2">{t("ops.premisesHint")}</p>

          <div className="space-y-1.5 sm:col-span-2">
            <Label>{t("ops.photo")}</Label>
            <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" capture="environment" className="hidden"
              onChange={(ev) => { setPhoto(ev.target.files?.[0] ?? null); ev.target.value = ""; }} />
            {photo && preview ? (
              <div className="flex items-center gap-3 rounded-lg border p-2">
                <img src={preview} alt="" className="size-16 rounded-md object-cover" />
                <p className="min-w-0 flex-1 truncate text-sm">{photo.name}</p>
                <Button type="button" variant="ghost" size="sm" onClick={() => setPhoto(null)}><X /> {t("ops.photoRemove")}</Button>
              </div>
            ) : (
              <Button type="button" variant="outline" onClick={() => fileRef.current?.click()}><Camera /> {t("ops.photoChoose")}</Button>
            )}
            <p className="text-xs text-muted-foreground">{t("ops.photoHint")}</p>
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="insp-note">{t("ops.noteLabel")}</Label>
            <Textarea id="insp-note" maxLength={500} placeholder={t("ops.notePh")} aria-invalid={!!e.note} {...form.register("note")} />
            {e.note && <p className="text-xs text-red-600">{e.note.message}</p>}
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="insp-officer">{t("ops.officerName")}</Label>
            <Input id="insp-officer" maxLength={80} placeholder={t("ops.officerPh")} {...form.register("officer")} />
          </div>
          {CLEARING.includes(outcome) && <div className="sm:col-span-2"><Notice tone="blue">{t("ops.proofRule", { n: MIN_PROOF_NOTE })}</Notice></div>}
          {serverError && <p role="alert" className="text-sm text-red-600 sm:col-span-2">{serverError}</p>}
          <div className="flex justify-end gap-2 sm:col-span-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>{t("common.cancel")}</Button>
            <Button type="submit" disabled={inspect.isPending}>{inspect.isPending ? t("ops.saving") : t("ops.saveInspection")}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
