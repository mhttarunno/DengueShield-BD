import {
  AlertTriangle, Brush, Bug, CalendarCheck, Container, Droplets, ExternalLink, ListChecks, RefreshCw, Megaphone, RotateCcw, Search, Shield, Sun, Trash2, Users,
  type LucideIcon,
} from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { EmergencyCard, PageHeader } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger, Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/overlays";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, Checkbox, Progress } from "@/components/ui/primitives";
import { DAILY_CHECKLIST, FAQ, INSPECTION_STEPS, RESOURCES, TOPICS, WEEKLY_CHECKLIST, type Bi } from "@/content/prevention";
import { useTranslation } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const ICONS: Record<string, LucideIcon> = {
  search: Search, droplets: Droplets, brush: Brush, trash: Trash2, container: Container, users: Users, refresh: RefreshCw, bug: Bug, shield: Shield,
};

/** Period key so checklists reset each day / week. */
function periodKey(kind: "daily" | "weekly") {
  const d = new Date();
  if (kind === "daily") return d.toISOString().slice(0, 10);
  const onejan = new Date(d.getFullYear(), 0, 1);
  const week = Math.ceil(((d.getTime() - onejan.getTime()) / 86400000 + onejan.getDay() + 1) / 7);
  return `${d.getFullYear()}-W${week}`;
}

function Checklist({ kind, items, title, description, icon }: { kind: "daily" | "weekly"; items: Bi[]; title: string; description: string; icon: React.ReactNode }) {
  const { t, lang, num } = useTranslation();
  const storageKey = `dsb-checklist-${kind}-${periodKey(kind)}`;
  const [done, setDone] = useState<number[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(storageKey) || "[]");
    } catch {
      return [];
    }
  });
  useEffect(() => localStorage.setItem(storageKey, JSON.stringify(done)), [done, storageKey]);
  const pct = Math.round((done.length / items.length) * 100);
  const toggle = (i: number) => setDone((d) => (d.includes(i) ? d.filter((x) => x !== i) : [...d, i]));

  return (
    <Card className="h-full">
      <CardHeader>
        <div className="flex items-start justify-between gap-2">
          <div>
            <CardTitle className="flex items-center gap-2">{icon} {title}</CardTitle>
            <CardDescription className="mt-1">{description}</CardDescription>
          </div>
          <Button variant="ghost" size="sm" onClick={() => setDone([])} disabled={!done.length}><RotateCcw /> {t("prevention.reset")}</Button>
        </div>
        <div className="mt-2">
          <div className="mb-1 flex justify-between text-xs"><span className="text-muted-foreground">{t("prevention.progress", { done: done.length, total: items.length })}</span><span className="font-medium">{num(pct)}%</span></div>
          <Progress value={pct} indicatorClassName={pct === 100 ? "bg-emerald-500" : undefined} />
        </div>
      </CardHeader>
      <CardContent className="space-y-1">
        {items.map((item, i) => (
          <label key={item.en} className={cn("flex cursor-pointer items-start gap-3 rounded-lg p-2 text-sm transition-colors hover:bg-muted/50", done.includes(i) && "text-muted-foreground line-through")}>
            <Checkbox checked={done.includes(i)} onCheckedChange={() => toggle(i)} className="mt-0.5" />
            {item[lang]}
          </label>
        ))}
        {pct === 100 && <motion.p initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="mt-2 rounded-lg bg-emerald-50 p-3 text-center text-sm font-medium text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">{t("prevention.allDone")}</motion.p>}
      </CardContent>
    </Card>
  );
}

export default function PreventionPage() {
  const { t, lang, num } = useTranslation();
  return (
    <>
      <PageHeader title={t("prevention.title")} description={t("prevention.description")} demo={false} />
      <Card className="mb-6 overflow-hidden border-0 bg-brand text-white">
        <div className="grid grid-cols-1 gap-4 p-6 md:grid-cols-[minmax(0,1fr)_auto] md:items-center md:p-8">
          <div>
            <p className="text-sm font-medium text-emerald-100">{t("prevention.heroKicker")}</p>
            <h3 className="mt-1 text-fluid-title font-semibold text-balance">{t("prevention.heroTitle")}</h3>
            <p className="mt-2 max-w-2xl text-sm text-emerald-50/90">{t("prevention.heroText")}</p>
          </div>
          <div className="flex flex-wrap gap-2 md:flex-col">
            <Button variant="secondary" asChild><Link to="/report-site"><Megaphone /> {t("prevention.reportSite")}</Link></Button>
            <Button variant="outline" className="border-white/40 bg-transparent text-white hover:bg-white/10" asChild><Link to="/analyzer">{t("prevention.checkPhoto")}</Link></Button>
            <Button variant="outline" className="border-white/40 bg-transparent text-white hover:bg-white/10" asChild><Link to="/assistant">{t("prevention.askAssistant")}</Link></Button>
          </div>
        </div>
      </Card>

      <Tabs defaultValue="checklists">
        <TabsList className="h-auto max-w-full flex-wrap justify-start">
          <TabsTrigger value="checklists"><ListChecks /> {t("prevention.tabs.checklists")}</TabsTrigger>
          <TabsTrigger value="topics"><Bug /> {t("prevention.tabs.topics")}</TabsTrigger>
          <TabsTrigger value="guide"><Search /> {t("prevention.tabs.guide")}</TabsTrigger>
          <TabsTrigger value="faq">{t("prevention.tabs.faq")}</TabsTrigger>
          <TabsTrigger value="resources"><Users /> {t("prevention.tabs.resources")}</TabsTrigger>
          <TabsTrigger value="emergency"><AlertTriangle /> {t("prevention.tabs.emergency")}</TabsTrigger>
        </TabsList>

        <TabsContent value="checklists">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Checklist kind="daily" items={DAILY_CHECKLIST} title={t("prevention.dailyTitle")} description={t("prevention.dailyDesc")} icon={<Sun className="size-4 text-amber-500" />} />
            <Checklist kind="weekly" items={WEEKLY_CHECKLIST} title={t("prevention.weeklyTitle")} description={t("prevention.weeklyDesc")} icon={<CalendarCheck className="size-4 text-primary" />} />
          </div>
        </TabsContent>

        <TabsContent value="topics">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {TOPICS.map((topic, i) => {
              const Icon = ICONS[topic.icon] ?? Bug;
              return (
                <motion.div key={topic.key} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}>
                  <Card className="h-full p-5">
                    <span className="flex size-10 items-center justify-center rounded-xl bg-accent text-primary"><Icon className="size-5" /></span>
                    <h3 className="mt-3 font-semibold">{topic.title[lang]}</h3>
                    <p className="mt-1.5 text-sm text-muted-foreground">{topic.body[lang]}</p>
                    <ul className="mt-3 space-y-1 text-sm">
                      {topic.tips.map((tip) => <li key={tip.en} className="flex gap-2"><span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary" />{tip[lang]}</li>)}
                    </ul>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        </TabsContent>

        <TabsContent value="guide">
          <Card>
            <CardHeader><CardTitle>{t("prevention.guideTitle")}</CardTitle><CardDescription>{t("prevention.guideDesc")}</CardDescription></CardHeader>
            <CardContent>
              <ol className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                {INSPECTION_STEPS.map((s, i) => (
                  <li key={s.title.en} className="relative rounded-xl border p-4">
                    <span className="flex size-8 items-center justify-center rounded-full bg-primary text-sm font-bold text-white">{num(i + 1)}</span>
                    <p className="mt-2 font-medium">{s.title[lang]}</p>
                    <p className="mt-1 text-sm text-muted-foreground">{s.text[lang]}</p>
                  </li>
                ))}
              </ol>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="faq">
          <Card className="px-5">
            <Accordion type="single" collapsible>
              {FAQ.map((f) => (
                <AccordionItem key={f.q.en} value={f.q.en}>
                  <AccordionTrigger>{f.q[lang]}</AccordionTrigger>
                  <AccordionContent>{f.a[lang]}</AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </Card>
        </TabsContent>

        <TabsContent value="resources">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {RESOURCES.map((r) => (
              <a key={r.url} href={r.url} target="_blank" rel="noreferrer" className="group">
                <Card className="h-full p-5 transition-colors group-hover:border-primary/40">
                  <p className="text-xs text-muted-foreground">{r.org[lang]}</p>
                  <p className="mt-1 flex items-center gap-1.5 font-medium group-hover:text-primary">{r.title[lang]} <ExternalLink className="size-3.5" /></p>
                </Card>
              </a>
            ))}
            <Card className="p-5 md:col-span-2 xl:col-span-3">
              <p className="font-medium">{t("prevention.shareTitle")}</p>
              <p className="mt-1 text-sm text-muted-foreground">
                {t("prevention.shareText")}
              </p>
              <Button variant="outline" size="sm" className="mt-3" onClick={() => window.print()}>{t("prevention.print")}</Button>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="emergency">
          <EmergencyCard className="max-w-2xl" />
        </TabsContent>
      </Tabs>
    </>
  );
}
