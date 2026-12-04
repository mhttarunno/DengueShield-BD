import { PanelLeftClose, PanelLeftOpen, ShieldCheck } from "lucide-react";
import { NavLink } from "react-router-dom";
import { Tooltip } from "@/components/ui/overlays";
import { useAlerts, useHealth } from "@/hooks/queries";
import { cn } from "@/lib/utils";
import { NAV } from "./nav";

export function Logo({ collapsed }: { collapsed?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#146C43] to-[#10B981] text-white shadow-lg shadow-emerald-900/30">
        <ShieldCheck className="size-5" />
      </span>
      {!collapsed && (
        <div className="leading-tight">
          <p className="text-[15px] font-bold tracking-tight text-white">DengueShield <span className="text-emerald-400">BD</span></p>
          <p className="text-[10px] uppercase tracking-widest text-emerald-200/60">AI · IoT Surveillance</p>
        </div>
      )}
    </div>
  );
}

export function SidebarNav({ collapsed, onNavigate }: { collapsed: boolean; onNavigate?: () => void }) {
  const { data: alerts } = useAlerts({ limit: 1 });
  const unread = alerts?.unread ?? 0;
  return (
    <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4 scroll-thin" aria-label="Main navigation">
      {NAV.map((group) => (
        <div key={group.label}>
          {!collapsed && <p className="mb-1.5 px-3 text-[10px] font-semibold uppercase tracking-widest text-sidebar-foreground/45">{group.label}</p>}
          <ul className="space-y-0.5">
            {group.items.map((item) => {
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
                      {isActive && <span className="absolute inset-y-1.5 left-0 w-1 rounded-r-full bg-emerald-400" />}
                      <item.icon className={cn("size-[18px] shrink-0", isActive && "text-emerald-400")} />
                      {!collapsed && <span className="truncate">{item.label}</span>}
                      {item.to === "/alerts" && unread > 0 && (
                        <span className={cn("rounded-full bg-red-500 text-[10px] font-bold text-white", collapsed ? "absolute right-1 top-1 size-2" : "ml-auto px-1.5 py-0.5")}>
                          {!collapsed && (unread > 99 ? "99+" : unread)}
                        </span>
                      )}
                    </>
                  )}
                </NavLink>
              );
              return <li key={item.to}>{collapsed ? <Tooltip content={item.label} side="right">{link}</Tooltip> : link}</li>;
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

export function ConnectionStatus({ collapsed }: { collapsed?: boolean }) {
  const { data, isError } = useHealth();
  const ok = !!data && !isError;
  return (
    <Tooltip content={ok ? `API connected · ${data!.version} · sensors: ${data!.providers.sensors}` : "Backend API unreachable"} side="right">
      <div className={cn("flex items-center gap-2 rounded-lg bg-white/5 px-3 py-2 text-xs text-sidebar-foreground/80", collapsed && "justify-center px-0")}>
        <span className="relative flex size-2.5">
          {ok && <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-60" />}
          <span className={cn("relative inline-flex size-2.5 rounded-full", ok ? "bg-emerald-400" : "bg-red-500")} />
        </span>
        {!collapsed && <span>{ok ? "System online · Simulation" : "API disconnected"}</span>}
      </div>
    </Tooltip>
  );
}

export function Sidebar({ collapsed, onToggle }: { collapsed: boolean; onToggle: () => void }) {
  return (
    <aside className={cn("hidden h-full shrink-0 flex-col bg-sidebar text-sidebar-foreground transition-[width] duration-300 lg:flex", collapsed ? "w-[72px]" : "w-64")}>
      <div className={cn("flex h-16 items-center border-b border-white/10 px-4", collapsed && "justify-center px-0")}>
        <Logo collapsed={collapsed} />
      </div>
      <SidebarNav collapsed={collapsed} />
      <div className="space-y-2 border-t border-white/10 p-3">
        <ConnectionStatus collapsed={collapsed} />
        <button
          onClick={onToggle}
          className={cn("flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-xs text-sidebar-foreground/70 hover:bg-white/5 hover:text-white", collapsed && "justify-center px-0")}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {collapsed ? <PanelLeftOpen className="size-4" /> : <><PanelLeftClose className="size-4" /> Collapse sidebar</>}
        </button>
      </div>
    </aside>
  );
}
