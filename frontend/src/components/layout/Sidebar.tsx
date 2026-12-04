import { PanelLeftClose, PanelLeftOpen, ShieldCheck } from "lucide-react";
import { motion } from "motion/react";
import { NavLink } from "react-router-dom";
import { Tooltip } from "@/components/ui/overlays";
import { useAlerts, useHealth } from "@/hooks/queries";
import { useTranslation } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { NAV, groupLabel, navLabel } from "./nav";

export function Logo({ collapsed }: { collapsed?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#146C43] to-[#10B981] text-white shadow-lg shadow-emerald-900/30">
        <ShieldCheck className="size-5" />
      </span>
      {!collapsed && (
        <p className="text-base font-bold leading-tight tracking-tight text-white">DengueShield <span className="text-emerald-400">BD</span></p>
      )}
    </div>
  );
}

export function SidebarNav({ collapsed, onNavigate }: { collapsed: boolean; onNavigate?: () => void }) {
  const { data: alerts } = useAlerts({ limit: 1 });
  const unread = alerts?.unread ?? 0;
  const { t, num } = useTranslation();
  return (
    <nav className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain px-3 py-4 scroll-thin" aria-label={t("nav.mainNav")}>
      {NAV.map((group) => (
        <div key={group.key}>
          {!collapsed && <p className="mb-1.5 px-3 text-[10px] font-semibold uppercase tracking-widest text-sidebar-foreground/45">{t(groupLabel(group))}</p>}
          <ul className="space-y-0.5">
            {group.items.map((item) => {
              const label = t(navLabel(item));
              const link = (
                <NavLink
                  to={item.to}
                  end={item.to === "/"}
                  onClick={onNavigate}
                  className={({ isActive }) =>
                    cn(
                      "group relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                      isActive ? "bg-white/10 text-white" : "text-sidebar-foreground/75 hover:bg-white/5 hover:text-white",
                      collapsed && "justify-center px-0",
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      {isActive && <motion.span layoutId="nav-active" className="absolute inset-y-1.5 left-0 w-1 rounded-r-full bg-emerald-400" transition={{ type: "spring", bounce: 0.2, duration: 0.4 }} />}
                      <item.icon className={cn("size-[18px] shrink-0", isActive && "text-emerald-400")} />
                      {!collapsed && <span className="truncate">{label}</span>}
                      {item.to === "/alerts" && unread > 0 && (
                        <span className={cn("rounded-full bg-red-500 text-[10px] font-bold text-white", collapsed ? "absolute right-1 top-1 size-2" : "ml-auto px-1.5 py-0.5")}>
                          {!collapsed && (unread > 99 ? `${num(99)}+` : num(unread))}
                        </span>
                      )}
                    </>
                  )}
                </NavLink>
              );
              return <li key={item.to}>{collapsed ? <Tooltip content={label} side="right">{link}</Tooltip> : link}</li>;
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

export function ConnectionStatus({ collapsed }: { collapsed?: boolean }) {
  const { data, isError } = useHealth();
  const { t } = useTranslation();
  const ok = !!data && !isError;
  return (
    <Tooltip content={ok ? t("sidebar.connectedTip", { version: data!.version, sensors: data!.providers.sensors }) : t("sidebar.unreachableTip")} side="right">
      <div className={cn("flex items-center gap-2 rounded-lg bg-white/5 px-3 py-2 text-xs text-sidebar-foreground/80", collapsed && "justify-center px-0")}>
        <span className="relative flex size-2.5">
          {ok && <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-60" />}
          <span className={cn("relative inline-flex size-2.5 rounded-full", ok ? "bg-emerald-400" : "bg-red-500")} />
        </span>
        {!collapsed && <span>{ok ? t("sidebar.online") : t("sidebar.offline")}</span>}
      </div>
    </Tooltip>
  );
}

export function Sidebar({ collapsed, onToggle }: { collapsed: boolean; onToggle: () => void }) {
  const { t } = useTranslation();
  return (
    <aside className={cn("hidden h-dvh shrink-0 flex-col overflow-hidden whitespace-nowrap bg-sidebar text-sidebar-foreground transition-[width] duration-300 ease-out lg:flex", collapsed ? "w-[72px]" : "w-64")}>
      <div className={cn("flex h-16 shrink-0 items-center border-b border-white/10 px-4", collapsed && "justify-center px-0")}>
        <Logo collapsed={collapsed} />
      </div>
      <SidebarNav collapsed={collapsed} />
      <div className="shrink-0 space-y-2 border-t border-white/10 p-3">
        <ConnectionStatus collapsed={collapsed} />
        <button
          onClick={onToggle}
          className={cn("flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-xs text-sidebar-foreground/70 hover:bg-white/5 hover:text-white", collapsed && "justify-center px-0")}
          aria-label={collapsed ? t("sidebar.expand") : t("sidebar.collapse")}
        >
          {collapsed ? <PanelLeftOpen className="size-4" /> : <><PanelLeftClose className="size-4" /> {t("sidebar.collapse")}</>}
        </button>
      </div>
    </aside>
  );
}
