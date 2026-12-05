import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, Select } from "@/components/ui/overlays";
import { Checkbox, Input, Label, Switch, Textarea } from "@/components/ui/primitives";
import { useLocations, useSiteCategories, useSiteMutations, useSpecies } from "@/hooks/queries";
import { useTranslation } from "@/lib/i18n";
import { useMemo } from "react";

export function NoteForm({ siteId }: { siteId: string }) {
  const { note } = useSiteMutations();
  const { t } = useTranslation();
  const noteSchema = useMemo(() => z.object({ note: z.string().trim().min(2, t("notes.min")).max(500, t("notes.max")) }), [t]);
  const form = useForm<{ note: string }>({ resolver: zodResolver(noteSchema), defaultValues: { note: "" } });
  return (
    <form className="space-y-2" onSubmit={form.handleSubmit((v) => !note.isPending && note.mutate({ id: siteId, note: v.note }, { onSuccess: () => form.reset() }))}>
      <Label htmlFor="note">{t("notes.label")}</Label>
      <Textarea id="note" placeholder={t("notes.placeholder")} {...form.register("note")} aria-invalid={!!form.formState.errors.note} />
      {form.formState.errors.note && <p className="text-xs text-red-600">{form.formState.errors.note.message}</p>}
      <Button type="submit" size="sm" disabled={note.isPending}>{note.isPending ? "…" : t("notes.save")}</Button>
    </form>
  );
}

type T = ReturnType<typeof useTranslation>["t"];
const makeSiteSchema = (t: T) => {
  const n = (min: number, max: number) => z.number({ message: t("siteForm.errNumber") }).min(min, t("siteForm.errRange", { min, max })).max(max, t("siteForm.errRange", { min, max }));
  return z.object({
    name: z.string().trim().min(3, t("siteForm.errName")).max(80),
    location_id: z.string().min(1, t("siteForm.errLocation")),
    category: z.string().min(1, t("siteForm.errCategory")),
    larvae_detected: z.boolean(),
    larva_count: n(0, 1000).int(),
    species: z.string(),
    stagnation_days: n(0, 60),
    water_depth_cm: n(0, 200),
    covered: z.boolean(),
    shaded: z.boolean(),
    indoor: z.boolean(),
    note: z.string().max(500).optional(),
  });
};
type SiteForm = z.infer<ReturnType<typeof makeSiteSchema>>;

export function RegisterSiteDialog({ open, onOpenChange, onCreated }: { open: boolean; onOpenChange: (o: boolean) => void; onCreated?: (id: string) => void }) {
  const { create } = useSiteMutations();
  const { t, tx } = useTranslation();
  const siteSchema = useMemo(() => makeSiteSchema(t), [t]);
  const { data: meta } = useLocations();
  const { data: cats } = useSiteCategories();
  const { data: species } = useSpecies();
  const form = useForm<SiteForm>({
    resolver: zodResolver(siteSchema),
    defaultValues: {
      name: "", location_id: "", category: "", larvae_detected: false, larva_count: 0, species: "none",
      stagnation_days: 1, water_depth_cm: 2, covered: false, shaded: false, indoor: false, note: "",
    },
  });
  const e = form.formState.errors;
  const larvae = form.watch("larvae_detected");

  const submit = form.handleSubmit((v) =>
    !create.isPending && create.mutate({ ...v, species: v.species === "none" ? null : v.species }, {
      onSuccess: (s) => {
        form.reset();
        onOpenChange(false);
        onCreated?.(s.id);
      },
    }),
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{t("siteForm.title")}</DialogTitle>
          <DialogDescription>{t("siteForm.desc")}</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="grid grid-cols-1 gap-4 overflow-y-auto p-5 sm:grid-cols-2">
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="name">{t("siteForm.name")}</Label>
            <Input id="name" placeholder={t("siteForm.namePh")} aria-invalid={!!e.name} {...form.register("name")} />
            {e.name && <p className="text-xs text-red-600">{e.name.message}</p>}
          </div>
          <div className="space-y-1.5">
            <Label>{t("ui.location")}</Label>
            <Controller control={form.control} name="location_id" render={({ field }) => (
              <Select ariaLabel={t("ui.location")} value={field.value} onValueChange={field.onChange} placeholder={t("ui.selectLocation")}
                options={(meta?.locations ?? []).map((l) => ({ value: l.id, label: `${l.name}, ${l.area}` }))} />
            )} />
            {e.location_id && <p className="text-xs text-red-600">{e.location_id.message}</p>}
          </div>
          <div className="space-y-1.5">
            <Label>{t("siteForm.sourceType")}</Label>
            <Controller control={form.control} name="category" render={({ field }) => (
              <Select ariaLabel={t("siteForm.sourceType")} value={field.value} onValueChange={field.onChange} placeholder={t("siteForm.selectType")}
                options={(cats ?? []).map((c) => ({ value: c.key, label: tx(`categories.${c.key}`, c.label) }))} />
            )} />
            {e.category && <p className="text-xs text-red-600">{e.category.message}</p>}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="stag">{t("siteForm.standing")}</Label>
            <Input id="stag" type="number" inputMode="decimal" step="0.5" min={0} max={60} {...form.register("stagnation_days", { valueAsNumber: true })} />
            {e.stagnation_days && <p className="text-xs text-red-600">{e.stagnation_days.message}</p>}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="depth">{t("siteForm.depth")}</Label>
            <Input id="depth" type="number" inputMode="decimal" step="0.5" min={0} max={200} {...form.register("water_depth_cm", { valueAsNumber: true })} />
            {e.water_depth_cm && <p className="text-xs text-red-600">{e.water_depth_cm.message}</p>}
          </div>
          <div className="flex flex-wrap gap-5 sm:col-span-2">
            {(["covered", "shaded", "indoor"] as const).map((k) => (
              <Controller key={k} control={form.control} name={k} render={({ field }) => (
                <label className="flex cursor-pointer items-center gap-2 text-sm"><Checkbox checked={field.value} onCheckedChange={(c) => field.onChange(!!c)} /> {t(`siteForm.${k}`)}</label>
              )} />
            ))}
          </div>
          <div className="flex items-center justify-between rounded-lg border p-3 sm:col-span-2">
            <div><p id="larvae-label" className="text-sm font-medium">{t("siteForm.larvae")}</p><p className="text-xs text-muted-foreground">{t("siteForm.larvaeQ")}</p></div>
            <Controller control={form.control} name="larvae_detected" render={({ field }) => <Switch aria-labelledby="larvae-label" checked={field.value} onCheckedChange={field.onChange} />} />
          </div>
          {larvae && (
            <>
              <div className="space-y-1.5">
                <Label htmlFor="count">{t("siteForm.count")}</Label>
                <Input id="count" type="number" inputMode="numeric" min={0} max={1000} {...form.register("larva_count", { valueAsNumber: true })} />
                {e.larva_count && <p className="text-xs text-red-600">{e.larva_count.message}</p>}
              </div>
              <div className="space-y-1.5">
                <Label>{t("siteForm.speciesKnown")}</Label>
                <Controller control={form.control} name="species" render={({ field }) => (
                  <Select ariaLabel={t("ui.species")} value={field.value} onValueChange={field.onChange}
                    options={[{ value: "none", label: t("siteForm.notIdentified") }, ...(species ?? []).map((s) => ({ value: s.key, label: s.name }))]} />
                )} />
              </div>
            </>
          )}
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="snote">{t("siteForm.notes")}</Label>
            <Textarea id="snote" {...form.register("note")} />
          </div>
          <div className="flex justify-end gap-2 sm:col-span-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>{t("common.cancel")}</Button>
            <Button type="submit" disabled={create.isPending}>{create.isPending ? t("siteForm.registering") : t("siteForm.register")}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
