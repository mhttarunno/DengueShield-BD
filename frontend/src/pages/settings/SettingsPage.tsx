import { CheckCircle2, Cpu, Database, Languages, Monitor, Moon, PlugZap, RefreshCw, RotateCcw, Sun, XCircle } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { ConfirmDialog, PageHeader } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/overlays";
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle, Input, Label, Switch } from "@/components/ui/primitives";
import { useSettings, type Theme } from "@/context/settings";
import { API_URL, errorMessage, http } from "@/lib/api";
import { LANGUAGES, useTranslation, type TKey } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { api } from "@/services/api";
import { useQueryClient } from "@tanstack/react-query";

const ROADMAP = ["iot", "cv", "ai", "db", "auth"] as const;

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
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetting, setResetting] = useState(false);
  const qc = useQueryClient();
  const { t, lang, setLanguage } = useTranslation();

  const runTest = async () => {
    setTesting(true);
    const t0 = performance.now();
    try {
      const h = await api.health();
      setTest({ ok: true, msg: t("settings.connected", { ms: Math.round(performance.now() - t0), app: h.app, version: h.version, vision: h.providers.vision, assistant: h.providers.assistant, sensors: h.providers.sensors }) });
    } catch (e) {
      setTest({ ok: false, msg: errorMessage(e) });
    } finally {
      setTesting(false);
    }
  };

  const resetDemo = async () => {
    setResetting(true);
    try {
      await http.post("/demo/reset");
      await qc.invalidateQueries();
      toast.success(t("settings.resetDone"));
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setResetting(false);
    }
  };

  return (
    <>
      <PageHeader title={t("settings.title")} description={t("settings.description")} demo={false} />
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>{t("settings.appearance")}</CardTitle></CardHeader>
          <CardContent className="divide-y">
            <Row label={t("language.label")} description={t("language.description")}>
              <div role="radiogroup" aria-label={t("language.label")} className="flex gap-1 rounded-lg bg-muted p-1">
                {LANGUAGES.map((l) => (
                  <button key={l.value} role="radio" aria-checked={lang === l.value} lang={l.value} onClick={() => setLanguage(l.value)}
                    className={cn("flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1.5 text-sm pointer-coarse:min-h-11", lang === l.value ? "bg-card shadow-sm" : "text-muted-foreground")}>
                    <Languages className="size-4" /> {l.label}
                  </button>
                ))}
              </div>
            </Row>
            <Row label={t("settings.theme")} description={t("settings.themeDesc")}>
              <div className="flex gap-1 rounded-lg bg-muted p-1">
                {([["light", Sun], ["dark", Moon], ["system", Monitor]] as [Theme, typeof Sun][]).map(([th, Icon]) => (
                  <button key={th} onClick={() => update({ theme: th })} className={cn("flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1.5 text-sm pointer-coarse:min-h-11", settings.theme === th ? "bg-card shadow-sm" : "text-muted-foreground")}>
                    <Icon className="size-4" /> {t(`settings.themes.${th}`)}
                  </button>
                ))}
              </div>
            </Row>
            <Row label={t("settings.displayName")} description={t("settings.displayNameDesc")}>
              <Input className="w-full sm:w-60" value={settings.displayName} maxLength={40} onChange={(e) => update({ displayName: e.target.value || "Demo User" })} />
            </Row>
            <Row label={t("settings.collapsed")} description={t("settings.collapsedDesc")}>
              <Switch checked={settings.sidebarCollapsed} onCheckedChange={(v) => update({ sidebarCollapsed: v })} />
            </Row>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>{t("settings.live")}</CardTitle></CardHeader>
          <CardContent className="divide-y">
            <Row label={t("settings.liveUpdates")} description={t("settings.liveUpdatesDesc")}>
              <Switch checked={settings.liveUpdates} onCheckedChange={(v) => update({ liveUpdates: v })} />
            </Row>
            <Row label={t("settings.interval")} description={t("settings.intervalDesc")}>
              <Select className="w-36 sm:w-40" ariaLabel={t("settings.interval")} value={String(settings.refreshSeconds)} onValueChange={(v) => update({ refreshSeconds: Number(v) })}
                options={[3, 5, 10, 30].map((n) => ({ value: String(n), label: t("settings.every", { s: n }) }))} />
            </Row>
            <Row label={t("settings.resetDemo")} description={t("settings.resetDemoDesc")}>
              <Button variant="outline" size="sm" onClick={() => setConfirmReset(true)}><RotateCcw /> {t("settings.resetDemo")}</Button>
            </Row>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>{t("settings.notifications")}</CardTitle><CardDescription>{t("settings.notificationsDesc")}</CardDescription></CardHeader>
          <CardContent className="divide-y">
            <Row label={t("settings.critical")}><Switch checked={settings.notifyCritical} onCheckedChange={(v) => update({ notifyCritical: v })} /></Row>
            <Row label={t("settings.high")}><Switch checked={settings.notifyHigh} onCheckedChange={(v) => update({ notifyHigh: v })} /></Row>
            <Row label={t("settings.deviceDisc")}><Switch checked={settings.notifyDevice} onCheckedChange={(v) => update({ notifyDevice: v })} /></Row>
            <Row label={t("settings.sms")} description={t("settings.smsDesc")}><Badge variant="muted">{t("settings.comingLater")}</Badge></Row>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><PlugZap className="size-4" /> {t("settings.api")}</CardTitle><CardDescription>{t("settings.apiDesc")}</CardDescription></CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-1.5"><Label>{t("settings.backendUrl")}</Label><Input readOnly value={API_URL} /></div>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={runTest} disabled={testing}><RefreshCw className={testing ? "animate-spin" : ""} /> {t("settings.test")}</Button>
              <Button variant="ghost" asChild><a href={`${API_URL}/docs`} target="_blank" rel="noreferrer">{t("settings.docs")}</a></Button>
            </div>
            {test && (
              <p className={cn("flex items-start gap-2 rounded-lg p-3 text-sm", test.ok ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200" : "bg-red-50 text-red-800 dark:bg-red-950 dark:text-red-200")}>
                {test.ok ? <CheckCircle2 className="mt-0.5 size-4 shrink-0" /> : <XCircle className="mt-0.5 size-4 shrink-0" />} {test.msg}
              </p>
            )}
          </CardContent>
        </Card>

        <Card className="xl:col-span-2">
          <CardHeader><CardTitle className="flex items-center gap-2"><Database className="size-4" /> {t("settings.roadmap")}</CardTitle><CardDescription>{t("settings.roadmapDesc")}</CardDescription></CardHeader>
          <CardContent className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-5">
            {ROADMAP.map((r) => (
              <div key={r} className="rounded-lg border p-3">
                <p className="flex items-center gap-1.5 text-sm font-medium"><Cpu className="size-3.5 text-primary" /> {t(`settings.rm.${r}.area` as TKey)}</p>
                <p className="mt-1 text-xs text-muted-foreground">{t(`settings.rm.${r}.items` as TKey)}</p>
                <Badge variant="warning" className="mt-2">{t("settings.planned")}</Badge>
              </div>
            ))}
          </CardContent>
        </Card>
        <div className="xl:col-span-2"><Button variant="ghost" onClick={reset}><RotateCcw /> {t("settings.restore")}</Button></div>
      </div>
      <ConfirmDialog open={confirmReset} onOpenChange={setConfirmReset} title={t("settings.resetConfirm")} description={t("settings.resetConfirmDesc")}
        confirmLabel={t("settings.resetDemo")} onConfirm={resetDemo} pending={resetting} />
    </>
  );
}
