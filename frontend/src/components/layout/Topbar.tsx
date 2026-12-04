import { Bell, Cpu, LogOut, Menu, Moon, Search, Settings, Sun, User } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import {
  Dialog, DialogContent, DialogTitle, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel,
  DropdownMenuSeparator, DropdownMenuTrigger, Tooltip,
} from "@/components/ui/overlays";
import { SeverityBadge } from "@/components/shared";
import { useSettings } from "@/context/settings";
import { useAlertMutations, useAlerts, useDevices } from "@/hooks/queries";
import { formatTime, timeAgo } from "@/lib/format";
import { cn } from "@/lib/utils";
import { titleForPath } from "./nav";
import { ConnectionStatus, Logo, SidebarNav } from "./Sidebar";
import { SearchDialog } from "./SearchDialog";

function Clock() {
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="hidden text-right leading-tight xl:block">
      <p className="text-sm font-semibold tabular-nums">{formatTime(now, true)}</p>
      <p className="text-[11px] text-muted-foreground">
        {now.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Dhaka" })} · BST
      </p>
    </div>
  );
}

function NotificationsMenu() {
  const { data } = useAlerts({ read: false, limit: 6 });
  const { markAll } = useAlertMutations();
  const navigate = useNavigate();
  const unread = data?.unread ?? 0;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="relative" aria-label={`Notifications, ${unread} unread`}>
          <Bell className="size-5" />
          {unread > 0 && (
            <span className="absolute right-1 top-1 flex min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
              {unread > 9 ? "9+" : unread}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-[22rem] p-0">
        <div className="flex items-center justify-between border-b px-3 py-2.5">
          <p className="text-sm font-semibold">Notifications</p>
          {unread > 0 && (
            <button className="cursor-pointer text-xs text-primary hover:underline" onClick={() => markAll.mutate()}>Mark all read</button>
          )}
        </div>
        <div className="max-h-80 overflow-y-auto scroll-thin">
          {data?.items.length ? (
            data.items.map((a) => (
              <DropdownMenuItem key={a.id} className="flex-col items-start gap-1 rounded-none border-b px-3 py-2.5 last:border-0" onSelect={() => navigate(`/alerts?focus=${a.id}`)}>
                <div className="flex w-full items-center justify-between gap-2">
                  <span className="truncate font-medium">{a.title}</span>
                  <SeverityBadge severity={a.severity} />
                </div>
                <span className="text-xs text-muted-foreground">{a.location_name} · {timeAgo(a.created_at)}</span>
              </DropdownMenuItem>
            ))
          ) : (
            <p className="p-6 text-center text-sm text-muted-foreground">You're all caught up.</p>
          )}
        </div>
        <div className="border-t p-1">
          <DropdownMenuItem className="justify-center text-primary" onSelect={() => navigate("/alerts")}>View all alerts</DropdownMenuItem>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function DeviceIndicator() {
  const { data } = useDevices();
  if (!data) return null;
  const total = data.online + data.offline + data.maintenance;
  return (
    <Tooltip content={`${data.online} online · ${data.offline} offline · ${data.maintenance} in maintenance`}>
      <Link to="/devices" className="hidden items-center gap-2 rounded-lg border bg-card px-2.5 py-1.5 text-xs font-medium hover:bg-muted md:flex">
        <Cpu className="size-4 text-primary" />
        <span className="tabular-nums">{data.online}/{total}</span>
        <span className="text-muted-foreground">devices</span>
        <span className={cn("size-2 rounded-full", data.offline > 0 ? "bg-amber-500" : "bg-emerald-500")} />
      </Link>
    </Tooltip>
  );
}

export function Topbar() {
  const { pathname } = useLocation();
  const { settings, update, isDark } = useSettings();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-3 border-b bg-card/85 px-4 backdrop-blur-md md:px-6">
      <Dialog open={mobileOpen} onOpenChange={setMobileOpen}>
        <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Open navigation" onClick={() => setMobileOpen(true)}>
          <Menu className="size-5" />
        </Button>
        <DialogContent side="left" className="border-0 bg-sidebar text-sidebar-foreground" aria-describedby={undefined}>
          <DialogTitle className="sr-only">Navigation</DialogTitle>
          <div className="flex h-16 items-center border-b border-white/10 px-4"><Logo /></div>
          <SidebarNav collapsed={false} onNavigate={() => setMobileOpen(false)} />
          <div className="border-t border-white/10 p-3"><ConnectionStatus /></div>
        </DialogContent>
      </Dialog>

      <h2 className="min-w-0 truncate text-base font-semibold md:text-lg">{titleForPath(pathname)}</h2>

      <button
        onClick={() => setSearchOpen(true)}
        className="ml-auto flex h-9 cursor-pointer items-center gap-2 rounded-lg border bg-background px-3 text-sm text-muted-foreground hover:bg-muted md:w-56 lg:ml-6"
        aria-label="Search"
      >
        <Search className="size-4" />
        <span className="hidden truncate whitespace-nowrap md:inline">Search…</span>
        <kbd className="ml-auto hidden whitespace-nowrap rounded border bg-card px-1.5 text-[10px] md:inline">Ctrl K</kbd>
      </button>
      <SearchDialog open={searchOpen} onOpenChange={setSearchOpen} />

      <div className="flex items-center gap-1 md:ml-auto md:gap-2">
        <DeviceIndicator />
        <Clock />
        <Tooltip content={isDark ? "Switch to light mode" : "Switch to dark mode"}>
          <Button variant="ghost" size="icon" aria-label="Toggle theme" onClick={() => update({ theme: isDark ? "light" : "dark" })}>
            {isDark ? <Sun className="size-5" /> : <Moon className="size-5" />}
          </Button>
        </Tooltip>
        <NotificationsMenu />
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="flex cursor-pointer items-center gap-2 rounded-full p-0.5 hover:bg-muted" aria-label="User menu">
              <span className="flex size-8 items-center justify-center rounded-full bg-gradient-to-br from-[#146C43] to-[#10B981] text-xs font-bold text-white">
                {settings.displayName.split(" ").map((w) => w[0]).slice(0, 2).join("")}
              </span>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuLabel className="text-foreground">
              <p className="text-sm font-semibold">{settings.displayName}</p>
              <p className="font-normal text-muted-foreground">Demo account · authentication coming later</p>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => navigate("/settings")}><User /> Profile & preferences</DropdownMenuItem>
            <DropdownMenuItem onSelect={() => navigate("/settings")}><Settings /> Settings</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem disabled className="opacity-50"><LogOut /> Sign out (not available in demo)</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
