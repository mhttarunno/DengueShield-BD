import {
  Brush, Bug, CalendarCheck, Container, Droplets, ExternalLink, ListChecks, RefreshCw, RotateCcw, Search, Shield, Sun, Trash2, Users,
  type LucideIcon,
} from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { PageHeader } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger, Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/overlays";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, Checkbox, Progress } from "@/components/ui/primitives";
import { DAILY_CHECKLIST, FAQ, INSPECTION_STEPS, RESOURCES, TOPICS, WEEKLY_CHECKLIST } from "@/content/prevention";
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

function Checklist({ kind, items, title, description, icon }: { kind: "daily" | "weekly"; items: string[]; title: string; description: string; icon: React.ReactNode }) {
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
          <Button variant="ghost" size="sm" onClick={() => setDone([])} disabled={!done.length}><RotateCcw /> Reset</Button>
        </div>
        <div className="mt-2">
          <div className="mb-1 flex justify-between text-xs"><span className="text-muted-foreground">{done.length} of {items.length} done</span><span className="font-medium">{pct}%</span></div>
          <Progress value={pct} indicatorClassName={pct === 100 ? "bg-emerald-500" : undefined} />
        </div>
      </CardHeader>
      <CardContent className="space-y-1">
        {items.map((item, i) => (
          <label key={item} className={cn("flex cursor-pointer items-start gap-3 rounded-lg p-2 text-sm transition-colors hover:bg-muted/50", done.includes(i) && "text-muted-foreground line-through")}>
            <Checkbox checked={done.includes(i)} onCheckedChange={() => toggle(i)} className="mt-0.5" />
            {item}
          </label>
        ))}
        {pct === 100 && <motion.p initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="mt-2 rounded-lg bg-emerald-50 p-3 text-center text-sm font-medium text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">Great job! Your home is safer from mosquito breeding.</motion.p>}
      </CardContent>
    </Card>
  );
}

export default function PreventionPage() {
  return (
    <>
      <PageHeader title="Prevention & Awareness Center" description="Practical, everyday actions that stop mosquitoes from breeding. Checklists are saved in your browser and reset each day/week." demo={false} />
      <Card className="mb-6 overflow-hidden border-0 bg-gradient-to-br from-[#0d2a1e] via-[#146C43] to-[#10B981] text-white">
        <div className="grid gap-4 p-6 md:grid-cols-[1fr_auto] md:items-center md:p-8">
          <div>
            <p className="text-sm font-medium text-emerald-100">The 10-minute weekly habit</p>
            <h3 className="mt-1 text-2xl font-semibold">Empty · Scrub · Cover · Discard</h3>
            <p className="mt-2 max-w-2xl text-sm text-emerald-50/90">Aedes mosquitoes need only about a week to develop from egg to adult. A short weekly check of every container around your home breaks the cycle before new mosquitoes emerge.</p>
          </div>
          <div className="flex gap-2">
            <Button variant="secondary" asChild><Link to="/analyzer">Check a photo</Link></Button>
            <Button variant="outline" className="border-white/40 bg-transparent text-white hover:bg-white/10" asChild><Link to="/assistant">Ask the assistant</Link></Button>
          </div>
        </div>
      </Card>

      <Tabs defaultValue="checklists">
        <TabsList>
          <TabsTrigger value="checklists"><ListChecks /> Checklists</TabsTrigger>
          <TabsTrigger value="topics"><Bug /> Learn</TabsTrigger>
          <TabsTrigger value="guide"><Search /> Inspection guide</TabsTrigger>
          <TabsTrigger value="faq">FAQ</TabsTrigger>
          <TabsTrigger value="resources"><Users /> Community resources</TabsTrigger>
        </TabsList>

        <TabsContent value="checklists">
          <div className="grid gap-6 lg:grid-cols-2">
            <Checklist kind="daily" items={DAILY_CHECKLIST} title="Daily prevention checklist" description="Quick habits for every day." icon={<Sun className="size-4 text-amber-500" />} />
            <Checklist kind="weekly" items={WEEKLY_CHECKLIST} title="Weekly household inspection" description="A thorough check once a week." icon={<CalendarCheck className="size-4 text-primary" />} />
          </div>
        </TabsContent>

        <TabsContent value="topics">
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {TOPICS.map((t, i) => {
              const Icon = ICONS[t.icon] ?? Bug;
              return (
                <motion.div key={t.key} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}>
                  <Card className="h-full p-5 transition-shadow hover:shadow-md">
                    <span className="flex size-10 items-center justify-center rounded-xl bg-accent text-primary"><Icon className="size-5" /></span>
                    <h3 className="mt-3 font-semibold">{t.title}</h3>
                    <p className="mt-1.5 text-sm text-muted-foreground">{t.body}</p>
                    <ul className="mt-3 space-y-1 text-sm">
                      {t.tips.map((tip) => <li key={tip} className="flex gap-2"><span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary" />{tip}</li>)}
                    </ul>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        </TabsContent>

        <TabsContent value="guide">
          <Card>
            <CardHeader><CardTitle>Breeding-site inspection guide</CardTitle><CardDescription>Follow these steps for a household or community inspection.</CardDescription></CardHeader>
            <CardContent>
              <ol className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {INSPECTION_STEPS.map((s, i) => (
                  <li key={s.title} className="relative rounded-xl border p-4">
                    <span className="flex size-8 items-center justify-center rounded-full bg-primary text-sm font-bold text-white">{i + 1}</span>
                    <p className="mt-2 font-medium">{s.title}</p>
                    <p className="mt-1 text-sm text-muted-foreground">{s.text}</p>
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
                <AccordionItem key={f.q} value={f.q}>
                  <AccordionTrigger>{f.q}</AccordionTrigger>
                  <AccordionContent>{f.a}</AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </Card>
        </TabsContent>

        <TabsContent value="resources">
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {RESOURCES.map((r) => (
              <a key={r.url} href={r.url} target="_blank" rel="noreferrer" className="group">
                <Card className="h-full p-5 transition-colors group-hover:border-primary/40">
                  <p className="text-xs text-muted-foreground">{r.org}</p>
                  <p className="mt-1 flex items-center gap-1.5 font-medium group-hover:text-primary">{r.title} <ExternalLink className="size-3.5" /></p>
                </Card>
              </a>
            ))}
            <Card className="p-5 md:col-span-2 xl:col-span-3">
              <p className="font-medium">Share the message</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Print the weekly checklist for your building, school or mosque notice board, and encourage neighbours to do their 10-minute check on the same day each week.
              </p>
              <Button variant="outline" size="sm" className="mt-3" onClick={() => window.print()}>Print this page</Button>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </>
  );
}
