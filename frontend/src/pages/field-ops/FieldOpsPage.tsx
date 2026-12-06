import { AlarmClock, CalendarClock, ClipboardCheck, ClipboardList, ExternalLink, MapPin, Megaphone, UserCog, Users } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { EmptyState, ErrorState, GridSkeleton, OriginBadge, PageHeader, RiskBadge, SiteStatusBadge, SourceBadge, StatCard } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/overlays";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/primitives";
import { useFieldQueue, useLocations, useTeams } from "@/hooks/queries";
import { formatDateTime, timeAgo } from "@/lib/format";
import { useTranslation } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { QueueItem } from "@/types";
import { AssignDialog, InspectionDialog, useDuration } from "./FieldOpsDialogs";

function DueChip({ item }: { item: QueueItem }) {
  const { t, locale } = useTranslation();
  const dur = useDuration();
  const tone = item.overdue
    ? "bg-red-50 text-red-700 ring-red-600/20 dark:bg-red-950 dark:text-red-300"
    : item.hours_left <= 24
      ? "bg-amber-50 text-amber-800 ring-amber-600/20 dark:bg-amber-950 dark:text-amber-300"
      : "bg-muted text-muted-foreground ring-border";
  return (
    <span title={formatDateTime(item.assignment.due_at, locale)} className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset", tone)}>
      <AlarmClock className="size-3" />
      {item.overdue ? t("ops.overdueBy", { time: dur(item.hours_left) }) : t("ops.dueIn", { time: dur(item.hours_left) })}
    </span>
  );
}

function TaskCard({ item, onAssign, onInspect }: { item: QueueItem; onAssign: () => void; onInspect: () => void }) {
  const { t, tx, locale } = useTranslation();
  return (
    <Card className={cn("relative overflow-hidden", item.overdue && "border-red-200 dark:border-red-900")}>
      <span className={cn("absolute inset-y-0 left-0 w-1.5", item.overdue ? "bg-red-600" : item.hours_left <= 24 ? "bg-amber-400" : "bg-emerald-500")} />
      <div className="flex flex-col gap-3 p-4 pl-6 lg:flex-row lg:items-center">
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs text-muted-foreground">{item.site_id}</span>
            <p className="font-medium">{item.name}</p>
            <RiskBadge level={item.risk.level} score={item.risk.score} />
            <SiteStatusBadge status={item.status} />
            <SourceBadge source={item.source} />
            <OriginBadge demo={item.demo} />
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
            <span className="flex items-center gap-1"><MapPin className="size-3" />{item.location_name}, {tx(`areas.${item.area}`, item.area)}</span>
            <span>{tx(`categories.${item.category}`, item.category_label)}</span>
            <span title={formatDateTime(item.reported_at, locale)}>{t("ops.reported", { when: timeAgo(item.reported_at, locale) })}</span>
            {item.tracking_id && <span className="font-mono">{t("ops.tracking", { id: item.tracking_id })}</span>}
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <DueChip item={item} />
            <span className="flex items-center gap-1 text-muted-foreground">
              <Users className="size-3" />
              {t("ops.assignedTo")}: <span className="font-medium text-foreground">{item.assignment.team_name}</span>
              {" · "}{item.assignment.assignee ?? t("ops.unassignedOfficer")}
              {item.assignment.auto && <span className="rounded bg-muted px-1.5 py-px">{t("ops.auto")}</span>}
            </span>
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <Button size="sm" onClick={onInspect}><ClipboardCheck /> {t("ops.inspect")}</Button>
          <Button size="sm" variant="outline" onClick={onAssign}><UserCog /> {t("ops.assign")}</Button>
          <Button size="sm" variant="ghost" asChild><Link to={`/breeding-sites?site=${item.site_id}`}><ExternalLink /> {t("ops.viewSite")}</Link></Button>
        </div>
      </div>
    </Card>
  );
}

export default function FieldOpsPage() {
  const { t, tx, num } = useTranslation();
  const [team, setTeam] = useState("all");
  const [area, setArea] = useState("all");
  const [due, setDue] = useState("all");
  const [assignItem, setAssignItem] = useState<QueueItem | null>(null);
  const [inspectItem, setInspectItem] = useState<QueueItem | null>(null);
  const { data: teams } = useTeams();
  const { data: meta } = useLocations();
  const { data, isLoading, error, refetch } = useFieldQueue({ team_id: team, area, due });
  const dur = useDuration();

  return (
    <>
      <PageHeader title={t("ops.title")} description={t("ops.description")} />

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label={t("ops.open")} value={data?.counts.open ?? 0} icon={<ClipboardList />} explanation={t("ops.openExpl")} index={0} />
        <StatCard label={t("ops.overdue")} value={data?.counts.overdue ?? 0} icon={<AlarmClock />} tone="red" explanation={t("ops.overdueExpl")} index={1} />
        <StatCard label={t("ops.due24")} value={data?.counts.due_24h ?? 0} icon={<CalendarClock />} tone="amber" explanation={t("ops.due24Expl")} index={2} />
        <StatCard label={t("ops.citizen")} value={data?.counts.citizen ?? 0} icon={<Megaphone />} tone="violet"
          explanation={t("ops.citizenExpl", { hours: data?.citizen_max_hours ?? 72 })} index={3} />
      </div>

      <div className="grid gap-5 xl:grid-cols-[1fr_20rem]">
        <div className="min-w-0 space-y-4">
          <Card className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-3">
            <Select ariaLabel={t("ops.allTeams")} value={team} onValueChange={setTeam}
              options={[{ value: "all", label: t("ops.allTeams") }, ...(teams ?? []).map((tm) => ({ value: tm.id, label: tm.name }))]} />
            <Select ariaLabel={t("ui.allAreas")} value={area} onValueChange={setArea}
              options={[{ value: "all", label: t("ui.allAreas") }, ...(meta?.areas ?? []).map((a) => ({ value: a, label: tx(`areas.${a}`, a) }))]} />
            <Select ariaLabel={t("ops.allDue")} value={due} onValueChange={setDue}
              options={[{ value: "all", label: t("ops.allDue") }, { value: "overdue", label: t("ops.onlyOverdue") }, { value: "due_24h", label: t("ops.onlyDue24") }]} />
          </Card>

          {error ? <ErrorState error={error} onRetry={refetch} /> : isLoading || !data ? <GridSkeleton count={4} className="h-28 sm:col-span-2 xl:col-span-4" /> : data.items.length === 0 ? (
            <EmptyState icon={<ClipboardCheck className="size-6" />} title={t("ops.empty")} description={t("ops.emptyDesc")} />
          ) : (
            <div className="space-y-3">
              {data.items.map((i) => <TaskCard key={i.site_id} item={i} onAssign={() => setAssignItem(i)} onInspect={() => setInspectItem(i)} />)}
            </div>
          )}
        </div>

        <aside className="space-y-5">
          <Card>
            <CardHeader>
              <CardTitle>{t("ops.teamLoad")}</CardTitle>
              <CardDescription>{t("ops.teamLoadDesc")}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {(data?.by_team ?? []).map((r) => (
                <button key={r.team_id} type="button" onClick={() => setTeam(team === r.team_id ? "all" : r.team_id)} aria-pressed={team === r.team_id}
                  className={cn("flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left text-sm hover:bg-muted", team === r.team_id && "bg-muted")}>
                  <span className="min-w-0 truncate">{r.team_name}</span>
                  <span className="flex shrink-0 items-center gap-1.5 tabular-nums">
                    <span className="rounded-full bg-muted px-2 text-xs">{num(r.open)}</span>
                    {r.overdue > 0 && <span className="rounded-full bg-red-100 px-2 text-xs text-red-700 dark:bg-red-950 dark:text-red-300">{num(r.overdue)}</span>}
                  </span>
                </button>
              ))}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>{t("ops.policy")}</CardTitle>
              <CardDescription>{t("ops.policyDesc")}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-1.5 text-sm">
              {(data?.sla_policy ?? []).map((p) => (
                <div key={p.risk_level} className="flex items-center justify-between">
                  <RiskBadge level={p.risk_level} />
                  <span className="tabular-nums">{dur(p.hours)}</span>
                </div>
              ))}
              {data && (
                <div className="space-y-1 pt-2 text-xs text-muted-foreground">
                  <p>{t("ops.policyCitizen", { hours: data.citizen_max_hours })}</p>
                  <p>{t("ops.policyFollowUp", { hours: data.follow_up_hours })}</p>
                </div>
              )}
            </CardContent>
          </Card>
        </aside>
      </div>

      <AssignDialog item={assignItem} onOpenChange={(o) => !o && setAssignItem(null)} />
      <InspectionDialog item={inspectItem} onOpenChange={(o) => !o && setInspectItem(null)} />
    </>
  );
}
