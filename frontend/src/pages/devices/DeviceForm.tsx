import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, Select } from "@/components/ui/overlays";
import { Input, Label } from "@/components/ui/primitives";
import { useDeviceMutations, useLocations } from "@/hooks/queries";
import { useTranslation } from "@/lib/i18n";
import type { Device } from "@/types";

type Msgs = { name: string; nameMax: string; location: string; firmware: string };
const makeSchema = (m: Msgs) => z.object({
  name: z.string().trim().min(3, m.name).max(60, m.nameMax),
  type: z.enum(["water_sentinel", "vision_node", "hybrid_station"]),
  location_id: z.string().min(1, m.location),
  camera_status: z.enum(["active", "inactive", "not_installed", "error"]),
  status: z.enum(["online", "offline", "maintenance"]),
  firmware: z.string().regex(/^\d+\.\d+\.\d+$/, m.firmware),
});
type FormValues = z.infer<ReturnType<typeof makeSchema>>;
const TYPES = ["water_sentinel", "vision_node", "hybrid_station"] as const;
const CAMERAS = ["active", "inactive", "not_installed", "error"] as const;

export function DeviceFormDialog({ open, onOpenChange, device }: { open: boolean; onOpenChange: (o: boolean) => void; device?: Device | null }) {
  const { t } = useTranslation();
  const { create, update } = useDeviceMutations();
  const { data: meta } = useLocations();
  const editing = !!device;
  // Rebuilt per language so validation messages follow the interface language.
  const schema = makeSchema({ name: t("deviceForm.errName"), nameMax: t("deviceForm.errNameMax"), location: t("deviceForm.errLocation"), firmware: t("deviceForm.errFirmware") });
  const form = useForm<FormValues>({ resolver: zodResolver(schema) });
  const e = form.formState.errors;
  const type = form.watch("type");

  useEffect(() => {
    if (!open) return;
    form.reset(device
      ? { name: device.name, type: device.type, location_id: device.location_id, camera_status: device.camera_status, status: device.status, firmware: device.firmware }
      : { name: "", type: "hybrid_station", location_id: "", camera_status: "active", status: "online", firmware: "1.4.2" });
  }, [open, device, form]);

  const busy = create.isPending || update.isPending;
  const submit = form.handleSubmit((v) => {
    if (busy) return; // no duplicate submissions
    const done = { onSuccess: () => onOpenChange(false) };
    const camera = v.type === "water_sentinel" ? "not_installed" : v.camera_status;
    if (editing) update.mutate({ id: device!.id, body: { name: v.name, location_id: v.location_id, status: v.status, camera_status: camera, firmware: v.firmware } }, done);
    else create.mutate({ name: v.name, type: v.type, location_id: v.location_id, camera_status: camera, firmware: v.firmware }, done);
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{editing ? t("deviceForm.editTitle", { id: device!.id }) : t("deviceForm.addTitle")}</DialogTitle>
          <DialogDescription>{editing ? t("deviceForm.editDesc") : t("deviceForm.addDesc")}</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="grid grid-cols-1 gap-4 overflow-y-auto p-5">
          <div className="space-y-1.5">
            <Label htmlFor="dname">{t("deviceForm.name")}</Label>
            <Input id="dname" placeholder={t("deviceForm.namePh")} aria-invalid={!!e.name} aria-describedby={e.name ? "dname-err" : undefined} {...form.register("name")} />
            {e.name && <p id="dname-err" role="alert" className="text-xs text-red-600">{e.name.message}</p>}
          </div>
          <div className="space-y-1.5">
            <Label>{t("deviceForm.type")}</Label>
            <Controller control={form.control} name="type" render={({ field }) => (
              <Select ariaLabel={t("deviceForm.type")} value={field.value} onValueChange={field.onChange} options={TYPES.map((v) => ({ value: v, label: t(`deviceType.${v}Long`) }))} disabled={editing} />
            )} />
            {editing && <p className="text-xs text-muted-foreground">{t("deviceForm.typeLocked")}</p>}
          </div>
          <div className="space-y-1.5">
            <Label>{t("ui.location")}</Label>
            <Controller control={form.control} name="location_id" render={({ field }) => (
              <Select ariaLabel={t("ui.location")} value={field.value} onValueChange={field.onChange} placeholder={t("ui.selectLocation")}
                options={(meta?.locations ?? []).map((l) => ({ value: l.id, label: `${l.name}, ${l.area}` }))} />
            )} />
            {e.location_id && <p role="alert" className="text-xs text-red-600">{e.location_id.message}</p>}
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>{t("deviceForm.cameraStatus")}</Label>
              <Controller control={form.control} name="camera_status" render={({ field }) => (
                <Select ariaLabel={t("deviceForm.cameraStatus")} value={type === "water_sentinel" ? "not_installed" : field.value} onValueChange={field.onChange} disabled={type === "water_sentinel"}
                  options={CAMERAS.map((v) => ({ value: v, label: t(`camera.${v}`) }))} />
              )} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="fw">{t("deviceForm.firmware")}</Label>
              <Input id="fw" inputMode="decimal" aria-invalid={!!e.firmware} {...form.register("firmware")} />
              {e.firmware && <p role="alert" className="text-xs text-red-600">{e.firmware.message}</p>}
            </div>
          </div>
          {editing && (
            <div className="space-y-1.5">
              <Label>{t("deviceForm.connection")}</Label>
              <Controller control={form.control} name="status" render={({ field }) => (
                <Select ariaLabel={t("deviceForm.connection")} value={field.value} onValueChange={field.onChange}
                  options={(["online", "maintenance", "offline"] as const).map((v) => ({ value: v, label: t(`deviceStatus.${v}`) }))} />
              )} />
            </div>
          )}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>{t("common.cancel")}</Button>
            <Button type="submit" disabled={busy}>{busy ? t("ui.saving") : editing ? t("ui.save") : t("deviceForm.submitAdd")}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function ConfirmRemoveDialog({ device, onOpenChange, onRemoved }: { device: Device | null; onOpenChange: (o: boolean) => void; onRemoved?: () => void }) {
  const { t } = useTranslation();
  const { remove } = useDeviceMutations();
  return (
    <Dialog open={!!device} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("deviceForm.removeTitle", { id: device?.id ?? "" })}</DialogTitle>
          <DialogDescription>{t("deviceForm.removeDesc", { name: device?.name ?? "" })}</DialogDescription>
        </DialogHeader>
        <div className="flex justify-end gap-2 p-5">
          <Button variant="outline" onClick={() => onOpenChange(false)}>{t("common.cancel")}</Button>
          <Button variant="destructive" disabled={remove.isPending} onClick={() => device && remove.mutate(device.id, { onSuccess: () => { onOpenChange(false); onRemoved?.(); } })}>
            {remove.isPending ? t("deviceForm.removing") : t("devices.remove")}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
