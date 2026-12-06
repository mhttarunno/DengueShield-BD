import { Bell, Cpu, LogIn, LogOut, Menu, Moon, Search, Settings, Sun, User } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import {
  Dialog, DialogContent, DialogTitle, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel,
  DropdownMenuSeparator, DropdownMenuTrigger, Tooltip,
} from "@/components/ui/overlays";
import { SeverityBadge } from "@/components/shared";
import { useSettings } from "@/context/settings";
import { useAlertMutations, useAlerts, useDevices } from "@/hooks/queries";
import { formatTime, timeAgo } from "@/lib/format";
import { LANGUAGES, useTranslation } from "@/lib/i18n";
import { useSession } from "@/lib/session";
import { cn } from "@/lib/utils";
import { authRequired, logout } from "@/services/auth";
import { ConnectionStatus, Logo, SidebarNav } from "./Sidebar";
import { SearchDialog } from "./SearchDialog";

/** Compact EN | বাংলা switch; the whole interface updates instantly. */
export function LanguageToggle() {
  const { lang, setLanguage, t } = useTranslation();
  return (
    <div role="radiogroup" aria-label={t("language.toggleAria")} className="flex shrink-0 items-center rounded-lg border bg-background p-0.5 text-xs font-semibold">
      {LANGUAGES.map((l) => (
        <button
          key={l.value}
          type="button"
          role="radio"
          aria-checked={lang === l.value}
          lang={l.value}
          onClick={() => setLanguage(l.value)}
          className={cn(
            "touch-hit cursor-pointer rounded-md px-2 py-1 leading-none transition-colors pointer-coarse:px-2.5 pointer-coarse:py-2",
            lang === l.value ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
          )}
        >
          {l.short}
        </button>
      ))}
    </div>
  );
}

function Clock() {
  const { t, locale, digits } = useTranslation();
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="hidden text-right leading-tight xl:block">
      <p className="text-sm font-semibold tabular-nums">{digits(formatTime(now, true))}</p>
      <p className="text-[11px] text-muted-foreground">
        {now.toLocaleDateString(locale, { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Dhaka" })} · {t("topbar.bst")}
      </p>
    </div>
  );
}

function NotificationsMenu() {
  const { data } = useAlerts({ read: false, limit: 6 });
  const { markAll } = useAlertMutations();
  const navigate = useNavigate();
  const { t, num, locale } = useTranslation();
  const unread = data?.unread ?? 0;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="relative" aria-label={t("topbar.notificationsAria", { count: unread })}>
          <Bell className="size-5" />
          {unread > 0 && (
            <span className="absolute right-1 top-1 flex min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
              {unread > 9 ? `${num(9)}+` : num(unread)}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-[min(22rem,calc(100vw-1.5rem))] p-0">
        <div className="flex items-center justify-between border-b px-3 py-2.5">
          <p className="text-sm font-semibold">{t("topbar.notifications")}</p>
          {unread > 0 && (
            <button className="touch-hit cursor-pointer text-xs text-primary hover:underline" onClick={() => markAll.mutate()}>{t("topbar.markAllRead")}</button>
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
                <span className="text-xs text-muted-foreground">{a.location_name} · {timeAgo(a.created_at, locale)}</span>
              </DropdownMenuItem>
            ))
          ) : (
            <p className="p-6 text-center text-sm text-muted-foreground">{t("topbar.caughtUp")}</p>
          )}
        </div>
        <div className="border-t p-1">
          <DropdownMenuItem className="justify-center text-primary" onSelect={() => navigate("/alerts")}>{t("topbar.viewAllAlerts")}</DropdownMenuItem>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function DeviceIndicator() {
  const { data } = useDevices();
  const { t, num } = useTranslation();
  if (!data) return null;
  const total = data.online + data.offline + data.maintenance;
  return (
    <Tooltip content={t("topbar.deviceTooltip", { online: data.online, offline: data.offline, maintenance: data.maintenance })}>
      <Link to="/devices" className="hidden items-center gap-2 rounded-lg border bg-card px-2.5 py-1.5 text-xs font-medium hover:bg-muted pointer-coarse:min-h-11 md:flex">
        <Cpu className="size-4 text-primary" />
        <span className="tabular-nums">{num(data.online)}/{num(total)}</span>
        <span className="text-muted-foreground">{t("topbar.devices")}</span>
        <span className={cn("size-2 rounded-full", data.offline > 0 ? "bg-amber-500" : "bg-emerald-500")} />
      </Link>
    </Tooltip>
  );
}

export function Topbar() {
  const { settings, update, isDark } = useSettings();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const navigate = useNavigate();
  const { t } = useTranslation();
  const session = useSession();
  const queryClient = useQueryClient();
  const displayName = session?.name || session?.email || settings.displayName;

  const signOut = async () => {
    await logout();
    queryClient.clear(); // drop cached data from the signed-in session
    navigate("/login", { replace: true });
  };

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
    <header className="glass relative z-30 flex h-16 shrink-0 items-center gap-2 border-b px-3 sm:gap-3 sm:px-4 md:px-6">
      <Dialog open={mobileOpen} onOpenChange={setMobileOpen}>
        <Button variant="ghost" size="icon" className="lg:hidden" aria-label={t("topbar.openNav")} onClick={() => setMobileOpen(true)}>
          <Menu className="size-5" />
        </Button>
        <DialogContent side="left" className="border-0 bg-sidebar text-sidebar-foreground" aria-describedby={undefined}>
          <DialogTitle className="sr-only">{t("topbar.navigation")}</DialogTitle>
          <div className="flex h-16 shrink-0 items-center border-b border-white/10 px-4"><Logo /></div>
          <SidebarNav collapsed={false} onNavigate={() => setMobileOpen(false)} />
          <div className="shrink-0 border-t border-white/10 p-3"><ConnectionStatus /></div>
        </DialogContent>
      </Dialog>

      <button
        onClick={() => setSearchOpen(true)}
        className="flex h-9 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg border bg-background/70 px-3 text-sm text-muted-foreground shadow-xs transition-colors hover:border-foreground/20 hover:bg-card pointer-coarse:h-11 pointer-coarse:min-w-11 md:w-64 md:justify-start"
        aria-label={t("topbar.searchAria")}
      >
        <Search className="size-4" />
        <span className="hidden truncate whitespace-nowrap md:inline">{t("topbar.search")}</span>
      </button>
      <SearchDialog open={searchOpen} onOpenChange={setSearchOpen} />

      <div className="ml-auto flex min-w-0 items-center gap-1 md:gap-2">
        <div className="flex items-center gap-3 md:mr-2 md:gap-5">
          <DeviceIndicator />
          <Clock />
          <LanguageToggle />
        </div>
        {/* on phones the theme switch lives in the profile menu, so the bar never crowds */}
        <Tooltip content={isDark ? t("topbar.toLight") : t("topbar.toDark")}>
          <Button variant="ghost" size="icon" className="hidden sm:inline-flex" aria-label={t("topbar.toggleTheme")} onClick={() => update({ theme: isDark ? "light" : "dark" })}>
            {isDark ? <Sun className="size-5" /> : <Moon className="size-5" />}
          </Button>
        </Tooltip>
        <NotificationsMenu />
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="touch-hit flex shrink-0 cursor-pointer items-center gap-2 rounded-full p-0.5 hover:bg-muted" aria-label={t("topbar.userMenu")}>
              <span className="flex size-8 items-center justify-center rounded-full bg-brand text-xs font-bold text-white">
                {displayName.split(/[\s@.]+/).filter(Boolean).map((w) => w[0]).slice(0, 2).join("").toUpperCase()}
              </span>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuLabel className="text-foreground">
              <p className="text-sm font-semibold">{displayName}</p>
              <p className="font-normal text-muted-foreground">{session ? (session.name && session.email) || t("topbar.signedIn") : t("topbar.demoAccount")}</p>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => navigate("/settings")}><User /> {t("topbar.profile")}</DropdownMenuItem>
            <DropdownMenuItem onSelect={() => navigate("/settings")}><Settings /> {t("topbar.settings")}</DropdownMenuItem>
            <DropdownMenuItem className="sm:hidden" onSelect={() => update({ theme: isDark ? "light" : "dark" })}>
              {isDark ? <Sun /> : <Moon />} {isDark ? t("topbar.toLight") : t("topbar.toDark")}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            {session
              ? <DropdownMenuItem onSelect={() => void signOut()}><LogOut /> {t("topbar.signOut")}</DropdownMenuItem>
              : !authRequired && <DropdownMenuItem onSelect={() => navigate("/login")}><LogIn /> {t("topbar.signIn")}</DropdownMenuItem>}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
