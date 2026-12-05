import { Cpu, Search, Target } from "lucide-react";
import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/overlays";
import { useDevices, useSites } from "@/hooks/queries";
import { translate, useTranslation } from "@/lib/i18n";
import { NAV_ITEMS, navDesc, navLabel } from "./nav";

interface Result { key: string; label: string; sub: string; to: string; icon: React.ReactNode; group: string }

export function SearchDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const [q, setQ] = useState("");
  const navigate = useNavigate();
  const { data: devices } = useDevices();
  const { data: sites } = useSites();
  const { t } = useTranslation();

  const results = useMemo<Result[]>(() => {
    const term = q.trim().toLowerCase();
    const match = (s: string) => !term || s.toLowerCase().includes(term);
    // Match the current language and English, so typing English always works.
    const pages = NAV_ITEMS.filter((i) => match(`${t(navLabel(i))} ${t(navDesc(i))} ${translate("en", navLabel(i))} ${translate("en", navDesc(i))}`)).map((i) => ({
      key: i.to, label: t(navLabel(i)), sub: t(navDesc(i)), to: i.to, icon: <i.icon className="size-4" />, group: t("topbar.searchPages"),
    }));
    if (!term) return pages;
    const devs = (devices?.items ?? []).filter((d) => match(`${d.id} ${d.name} ${d.location_name} ${d.area}`)).slice(0, 5).map((d) => ({
      key: d.id, label: d.name, sub: `${d.id} · ${d.location_name}`, to: `/devices/${d.id}`, icon: <Cpu className="size-4" />, group: t("topbar.searchDevices"),
    }));
    const st = (sites?.items ?? []).filter((s) => match(`${s.id} ${s.citizen?.tracking_id ?? ""} ${s.name} ${s.location_name} ${s.category_label}`)).slice(0, 5).map((s) => ({
      key: s.id, label: s.name, sub: `${s.id}${s.citizen ? ` · ${s.citizen.tracking_id}` : ""} · ${s.location_name}`, to: `/breeding-sites?site=${s.id}`,
      icon: <Target className="size-4" />, group: t("topbar.searchSites"),
    }));
    return [...pages, ...devs, ...st];
  }, [q, devices, sites, t]);

  const go = (to: string) => {
    onOpenChange(false);
    setQ("");
    navigate(to);
  };

  const groups = [...new Set(results.map((r) => r.group))];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="top-3 max-w-xl translate-y-0 overflow-hidden p-0 sm:top-[15%]" aria-describedby={undefined}>
        <DialogTitle className="sr-only">{t("topbar.searchAria")}</DialogTitle>
        <div className="flex items-center gap-2 border-b pl-4 pr-12">
          <Search className="size-4 text-muted-foreground" />
          <input
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && results[0] && go(results[0].to)}
            placeholder={t("topbar.searchPlaceholder")}
            className="h-12 min-w-0 flex-1 bg-transparent text-sm outline-none pointer-coarse:text-base"
          />
        </div>
        <div className="max-h-[min(24rem,60dvh)] overflow-y-auto overscroll-contain p-2 scroll-thin">
          {results.length === 0 && <p className="p-6 text-center text-sm text-muted-foreground">{t("topbar.searchEmpty")} · “{q}”</p>}
          {groups.map((g) => (
            <div key={g} className="mb-2">
              <p className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{g}</p>
              {results.filter((r) => r.group === g).map((r) => (
                <button key={r.key} onClick={() => go(r.to)} className="flex w-full cursor-pointer items-center gap-3 rounded-md px-2 py-2 text-left hover:bg-muted">
                  <span className="flex size-8 items-center justify-center rounded-md bg-accent text-accent-foreground">{r.icon}</span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium">{r.label}</span>
                    <span className="block truncate text-xs text-muted-foreground">{r.sub}</span>
                  </span>
                </button>
              ))}
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
