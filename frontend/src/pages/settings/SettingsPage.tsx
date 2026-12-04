import { CheckCircle2, Cpu, Database, Monitor, Moon, PlugZap, RefreshCw, RotateCcw, Sun, XCircle } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { PageHeader } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/overlays";
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle, Input, Label, Switch } from "@/components/ui/primitives";
import { useSettings, type Theme } from "@/context/settings";
import { API_URL, errorMessage, http } from "@/lib/api";
import { cn } from "@/lib/utils";
import { api } from "@/services/api";
import { useQueryClient } from "@tanstack/react-query";

const ROADMAP = [
  { area: "IoT integration", items: "ESP32 / ESP32-CAM, pH, turbidity, DHT22, water-level, light and GPS modules via MQTT/HTTP ingestion" },
  { area: "Computer vision", items: "YOLO object detection, larvae detection, species classification, container classification, segmentation" },
  { area: "AI / LLM", items: "LLM chatbot with RAG over verified public-health sources, context-aware analysis, natural-language reports" },
  { area: "Database", items: "PostgreSQL (+PostGIS) replacing the in-memory demo store" },
  { area: "Authentication", items: "Registration, login, JWT, role-based access, admin and public dashboards" },
];

function Row({ label, description, children }: { label: string; description?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2 py-3.5 sm:flex-row sm:items-center sm:justify-between">
      <div><p className="text-sm font-medium">{label}</p>{description && <p className="text-xs text-muted-foreground">{description}</p>}</div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

export default function SettingsPage() {
  const { settings, update, reset } = useSettings();
  const [test, setTest] = useState<{ ok: boolean; msg: string } | null>(null);
  const [testing, setTesting] = useState(false);
  const qc = useQueryClient();

  const runTest = async () => {
    setTesting(true);
    const t0 = performance.now();
    try {
      const h = await api.health();
      setTest({ ok: true, msg: `Connected in ${Math.round(performance.now() - t0)} ms · ${h.app} v${h.version} · vision: ${h.providers.vision}, assistant: ${h.providers.assistant}, sensors: ${h.providers.sensors}` });
    } catch (e) {
      setTest({ ok: false, msg: errorMessage(e) });
    } finally {
      setTesting(false);
    }
  };

  const resetDemo = async () => {
    try {
      await http.post("/demo/reset");
      await qc.invalidateQueries();
      toast.success("Demo data reset to the original seed");
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  return (
    <>
      <PageHeader title="Settings" description="Preferences are stored in this browser. Account and role settings will arrive with authentication." demo={false} />
      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Appearance & profile</CardTitle></CardHeader>
          <CardContent className="divide-y">
            <Row label="Theme" description="Light, dark or follow your system setting.">
              <div className="flex gap-1 rounded-lg bg-muted p-1">
                {([["light", Sun], ["dark", Moon], ["system", Monitor]] as [Theme, typeof Sun][]).map(([t, Icon]) => (
                  <button key={t} onClick={() => update({ theme: t })} className={cn("flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1.5 text-sm capitalize", settings.theme === t ? "bg-card shadow-sm" : "text-muted-foreground")}>
                    <Icon className="size-4" /> {t}
                  </button>
                ))}
              </div>
            </Row>
            <Row label="Display name" description="Shown in the top bar (profile placeholder).">
              <Input className="w-60" value={settings.displayName} maxLength={40} onChange={(e) => update({ displayName: e.target.value || "Demo User" })} />
            </Row>
            <Row label="Collapsed sidebar" description="Show only icons in the desktop sidebar.">
              <Switch checked={settings.sidebarCollapsed} onCheckedChange={(v) => update({ sidebarCollapsed: v })} />
            </Row>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Live data simulation</CardTitle></CardHeader>
          <CardContent className="divide-y">
            <Row label="Live updates" description="Automatically refresh sensor readings, alerts and dashboards.">
              <Switch checked={settings.liveUpdates} onCheckedChange={(v) => update({ liveUpdates: v })} />
            </Row>
            <Row label="Refresh interval" description="How often live monitoring polls the API.">
              <Select className="w-40" ariaLabel="Refresh interval" value={String(settings.refreshSeconds)} onValueChange={(v) => update({ refreshSeconds: Number(v) })}
                options={[{ value: "3", label: "Every 3 s" }, { value: "5", label: "Every 5 s" }, { value: "10", label: "Every 10 s" }, { value: "30", label: "Every 30 s" }]} />
            </Row>
            <Row label="Reset demo data" description="Restore devices, sites and alerts to the original seed on the backend.">
              <Button variant="outline" size="sm" onClick={resetDemo}><RotateCcw /> Reset demo data</Button>
            </Row>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Notifications</CardTitle><CardDescription>Pop-up toasts for newly generated alerts</CardDescription></CardHeader>
          <CardContent className="divide-y">
            <Row label="Critical alerts"><Switch checked={settings.notifyCritical} onCheckedChange={(v) => update({ notifyCritical: v })} /></Row>
            <Row label="High-severity alerts"><Switch checked={settings.notifyHigh} onCheckedChange={(v) => update({ notifyHigh: v })} /></Row>
            <Row label="Device disconnections"><Switch checked={settings.notifyDevice} onCheckedChange={(v) => update({ notifyDevice: v })} /></Row>
            <Row label="SMS / email delivery" description="Planned — requires authentication and a messaging provider."><Badge variant="muted">Coming later</Badge></Row>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><PlugZap className="size-4" /> API connection</CardTitle><CardDescription>Configured through VITE_API_URL in frontend/.env</CardDescription></CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-1.5"><Label>Backend URL</Label><Input readOnly value={API_URL} /></div>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={runTest} disabled={testing}><RefreshCw className={testing ? "animate-spin" : ""} /> Test connection</Button>
              <Button variant="ghost" asChild><a href={`${API_URL}/docs`} target="_blank" rel="noreferrer">Open API docs (Swagger)</a></Button>
            </div>
            {test && (
              <p className={cn("flex items-start gap-2 rounded-lg p-3 text-sm", test.ok ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200" : "bg-red-50 text-red-800 dark:bg-red-950 dark:text-red-200")}>
                {test.ok ? <CheckCircle2 className="mt-0.5 size-4 shrink-0" /> : <XCircle className="mt-0.5 size-4 shrink-0" />} {test.msg}
              </p>
            )}
          </CardContent>
        </Card>

        <Card className="xl:col-span-2">
          <CardHeader><CardTitle className="flex items-center gap-2"><Database className="size-4" /> Integration roadmap</CardTitle><CardDescription>The architecture keeps clear boundaries so these can be added without redesigning the UI.</CardDescription></CardHeader>
          <CardContent className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
            {ROADMAP.map((r) => (
              <div key={r.area} className="rounded-lg border p-3">
                <p className="flex items-center gap-1.5 text-sm font-medium"><Cpu className="size-3.5 text-primary" /> {r.area}</p>
                <p className="mt-1 text-xs text-muted-foreground">{r.items}</p>
                <Badge variant="warning" className="mt-2">Planned</Badge>
              </div>
            ))}
          </CardContent>
        </Card>
        <div className="xl:col-span-2"><Button variant="ghost" onClick={reset}><RotateCcw /> Restore default preferences</Button></div>
      </div>
    </>
  );
}
