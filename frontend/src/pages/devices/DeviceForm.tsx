import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, Select } from "@/components/ui/overlays";
import { Input, Label } from "@/components/ui/primitives";
import { useDeviceMutations, useLocations } from "@/hooks/queries";
import type { Device } from "@/types";

const schema = z.object({
  name: z.string().trim().min(3, "Name must be at least 3 characters").max(60, "Max 60 characters"),
  type: z.enum(["water_sentinel", "vision_node", "hybrid_station"]),
  location_id: z.string().min(1, "Choose a location"),
  camera_status: z.enum(["active", "inactive", "not_installed", "error"]),
  status: z.enum(["online", "offline", "maintenance"]),
  firmware: z.string().regex(/^\d+\.\d+\.\d+$/, "Use the format 1.4.2"),
});
type FormValues = z.infer<typeof schema>;

const TYPE_OPTIONS = [
  { value: "water_sentinel", label: "Water Sentinel (ESP32 + water sensors)" },
  { value: "vision_node", label: "Vision Node (ESP32-CAM)" },
  { value: "hybrid_station", label: "Hybrid Station (sensors + camera)" },
];

export function DeviceFormDialog({ open, onOpenChange, device }: { open: boolean; onOpenChange: (o: boolean) => void; device?: Device | null }) {
  const { create, update } = useDeviceMutations();
  const { data: meta } = useLocations();
  const editing = !!device;
  const form = useForm<FormValues>({ resolver: zodResolver(schema) });
  const e = form.formState.errors;
  const type = form.watch("type");

  useEffect(() => {
    if (!open) return;
    form.reset(device
      ? { name: device.name, type: device.type, location_id: device.location_id, camera_status: device.camera_status, status: device.status, firmware: device.firmware }
      : { name: "", type: "hybrid_station", location_id: "", camera_status: "active", status: "online", firmware: "1.4.2" });
  }, [open, device, form]);

  const submit = form.handleSubmit((v) => {
    const done = { onSuccess: () => onOpenChange(false) };
    const camera = v.type === "water_sentinel" ? "not_installed" : v.camera_status;
    if (editing) update.mutate({ id: device!.id, body: { name: v.name, location_id: v.location_id, status: v.status, camera_status: camera, firmware: v.firmware } }, done);
    else create.mutate({ name: v.name, type: v.type, location_id: v.location_id, camera_status: camera, firmware: v.firmware }, done);
  });
  const busy = create.isPending || update.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{editing ? `Edit ${device!.id}` : "Add a demo device"}</DialogTitle>
          <DialogDescription>{editing ? "Update device information (demo store only)." : "Creates a simulated device that immediately starts producing demo readings."}</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="grid grid-cols-1 gap-4 overflow-y-auto p-5">
          <div className="space-y-1.5">
            <Label htmlFor="dname">Device name</Label>
            <Input id="dname" placeholder="e.g. Mirpur School Rooftop Node" {...form.register("name")} />
            {e.name && <p className="text-xs text-red-600">{e.name.message}</p>}
          </div>
          <div className="space-y-1.5">
            <Label>Device type</Label>
            <Controller control={form.control} name="type" render={({ field }) => (
              <Select ariaLabel="Device type" value={field.value} onValueChange={field.onChange} options={TYPE_OPTIONS} disabled={editing} />
            )} />
            {editing && <p className="text-xs text-muted-foreground">Device type cannot be changed after installation.</p>}
          </div>
          <div className="space-y-1.5">
            <Label>Location</Label>
            <Controller control={form.control} name="location_id" render={({ field }) => (
              <Select ariaLabel="Location" value={field.value} onValueChange={field.onChange} placeholder="Select location"
                options={(meta?.locations ?? []).map((l) => ({ value: l.id, label: `${l.name}, ${l.area}` }))} />
            )} />
            {e.location_id && <p className="text-xs text-red-600">{e.location_id.message}</p>}
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Camera status</Label>
              <Controller control={form.control} name="camera_status" render={({ field }) => (
                <Select ariaLabel="Camera" value={type === "water_sentinel" ? "not_installed" : field.value} onValueChange={field.onChange} disabled={type === "water_sentinel"}
                  options={[{ value: "active", label: "Active" }, { value: "inactive", label: "Inactive" }, { value: "not_installed", label: "Not installed" }, { value: "error", label: "Error" }]} />
              )} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="fw">Firmware version</Label>
              <Input id="fw" {...form.register("firmware")} />
              {e.firmware && <p className="text-xs text-red-600">{e.firmware.message}</p>}
            </div>
          </div>
          {editing && (
            <div className="space-y-1.5">
              <Label>Connection status (simulated)</Label>
              <Controller control={form.control} name="status" render={({ field }) => (
                <Select ariaLabel="Status" value={field.value} onValueChange={field.onChange}
                  options={[{ value: "online", label: "Online" }, { value: "maintenance", label: "Maintenance" }, { value: "offline", label: "Offline" }]} />
              )} />
            </div>
          )}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={busy}>{busy ? "Saving…" : editing ? "Save changes" : "Add device"}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function ConfirmRemoveDialog({ device, onOpenChange, onRemoved }: { device: Device | null; onOpenChange: (o: boolean) => void; onRemoved?: () => void }) {
  const { remove } = useDeviceMutations();
  return (
    <Dialog open={!!device} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Remove {device?.id}?</DialogTitle>
          <DialogDescription>This removes “{device?.name}” from the in-memory demo store. Linked breeding sites will keep their records. Restarting the backend restores the seed data.</DialogDescription>
        </DialogHeader>
        <div className="flex justify-end gap-2 p-5">
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button variant="destructive" disabled={remove.isPending} onClick={() => device && remove.mutate(device.id, { onSuccess: () => { onOpenChange(false); onRemoved?.(); } })}>
            {remove.isPending ? "Removing…" : "Remove device"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
