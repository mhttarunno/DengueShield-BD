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
    <form className="space-y-2" onSubmit={form.handleSubmit((v) => note.mutate({ id: siteId, note: v.note }, { onSuccess: () => form.reset() }))}>
      <Label htmlFor="note">{t("notes.label")}</Label>
      <Textarea id="note" placeholder={t("notes.placeholder")} {...form.register("note")} aria-invalid={!!form.formState.errors.note} />
      {form.formState.errors.note && <p className="text-xs text-red-600">{form.formState.errors.note.message}</p>}
      <Button type="submit" size="sm" disabled={note.isPending}>{note.isPending ? "…" : t("notes.save")}</Button>
    </form>
  );
}

const siteSchema = z.object({
  name: z.string().trim().min(3, "Name must be at least 3 characters").max(80),
  location_id: z.string().min(1, "Choose a location"),
  category: z.string().min(1, "Choose a source type"),
  larvae_detected: z.boolean(),
  larva_count: z.number({ message: "Enter a number" }).int().min(0).max(1000),
  species: z.string(),
  stagnation_days: z.number({ message: "Enter a number" }).min(0).max(60),
  water_depth_cm: z.number({ message: "Enter a number" }).min(0).max(200),
  covered: z.boolean(),
  shaded: z.boolean(),
  indoor: z.boolean(),
  note: z.string().max(500).optional(),
});
type SiteForm = z.infer<typeof siteSchema>;

export function RegisterSiteDialog({ open, onOpenChange, onCreated }: { open: boolean; onOpenChange: (o: boolean) => void; onCreated?: (id: string) => void }) {
  const { create } = useSiteMutations();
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
    create.mutate({ ...v, species: v.species === "none" ? null : v.species }, {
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
          <DialogTitle>Register a breeding / monitoring site</DialogTitle>
          <DialogDescription>Demo record — stored in memory until the backend restarts. Weather values are taken from a nearby device when available.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="grid grid-cols-1 gap-4 overflow-y-auto p-5 sm:grid-cols-2">
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="name">Site name</Label>
            <Input id="name" placeholder="e.g. Rooftop garden drums" {...form.register("name")} />
            {e.name && <p className="text-xs text-red-600">{e.name.message}</p>}
          </div>
          <div className="space-y-1.5">
            <Label>Location</Label>
            <Controller control={form.control} name="location_id" render={({ field }) => (
              <Select ariaLabel="Location" value={field.value} onValueChange={field.onChange} placeholder="Select location"
                options={(meta?.locations ?? []).map((l) => ({ value: l.id, label: `${l.name}, ${l.area}` }))} />
            )} />
            {e.location_id && <p className="text-xs text-red-600">{e.location_id.message}</p>}
          </div>
          <div className="space-y-1.5">
            <Label>Source type</Label>
            <Controller control={form.control} name="category" render={({ field }) => (
              <Select ariaLabel="Source type" value={field.value} onValueChange={field.onChange} placeholder="Select type"
                options={(cats ?? []).map((c) => ({ value: c.key, label: c.label }))} />
            )} />
            {e.category && <p className="text-xs text-red-600">{e.category.message}</p>}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="stag">Standing water (days)</Label>
            <Input id="stag" type="number" step="0.5" {...form.register("stagnation_days", { valueAsNumber: true })} />
            {e.stagnation_days && <p className="text-xs text-red-600">{e.stagnation_days.message}</p>}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="depth">Water depth (cm)</Label>
            <Input id="depth" type="number" step="0.5" {...form.register("water_depth_cm", { valueAsNumber: true })} />
            {e.water_depth_cm && <p className="text-xs text-red-600">{e.water_depth_cm.message}</p>}
          </div>
          <div className="flex flex-wrap gap-5 sm:col-span-2">
            {(["covered", "shaded", "indoor"] as const).map((k) => (
              <Controller key={k} control={form.control} name={k} render={({ field }) => (
                <label className="flex items-center gap-2 text-sm capitalize"><Checkbox checked={field.value} onCheckedChange={(c) => field.onChange(!!c)} /> {k}</label>
              )} />
            ))}
          </div>
          <div className="flex items-center justify-between rounded-lg border p-3 sm:col-span-2">
            <div><p className="text-sm font-medium">Larvae observed</p><p className="text-xs text-muted-foreground">Were mosquito larvae seen during inspection?</p></div>
            <Controller control={form.control} name="larvae_detected" render={({ field }) => <Switch checked={field.value} onCheckedChange={field.onChange} />} />
          </div>
          {larvae && (
            <>
              <div className="space-y-1.5">
                <Label htmlFor="count">Approximate larva count</Label>
                <Input id="count" type="number" {...form.register("larva_count", { valueAsNumber: true })} />
                {e.larva_count && <p className="text-xs text-red-600">{e.larva_count.message}</p>}
              </div>
              <div className="space-y-1.5">
                <Label>Species (if known)</Label>
                <Controller control={form.control} name="species" render={({ field }) => (
                  <Select ariaLabel="Species" value={field.value} onValueChange={field.onChange}
                    options={[{ value: "none", label: "Not identified" }, ...(species ?? []).map((s) => ({ value: s.key, label: s.name }))]} />
                )} />
              </div>
            </>
          )}
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="snote">Notes (optional)</Label>
            <Textarea id="snote" {...form.register("note")} />
          </div>
          <div className="flex justify-end gap-2 sm:col-span-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={create.isPending}>{create.isPending ? "Registering…" : "Register site"}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
