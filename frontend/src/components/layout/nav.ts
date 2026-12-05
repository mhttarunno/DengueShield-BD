import {
  Activity, BarChart3, Bell, BookOpen, Bot, ClipboardList, CloudRain, Cpu, Droplets, FileText, Gauge, ImageUp, LayoutDashboard, MapPinned, Megaphone, ScanSearch, Settings, Target,
  type LucideIcon,
} from "lucide-react";
import type { Dictionary, TKey } from "@/lib/i18n";

type NavKey = keyof Dictionary["nav"]["items"];
type GroupKey = keyof Dictionary["nav"]["groups"];

export interface NavItem { to: string; key: NavKey; icon: LucideIcon }
export interface NavGroup { key: GroupKey; items: NavItem[] }

export const NAV: NavGroup[] = [
  { key: "overview", items: [{ to: "/", key: "overview", icon: LayoutDashboard }] },
  // Field work and citizen reporting come first: finding and clearing sites is the core job.
  {
    key: "field",
    items: [
      { to: "/field-ops", key: "fieldOps", icon: ClipboardList },
      { to: "/breeding-sites", key: "sites", icon: Target },
      { to: "/map", key: "map", icon: MapPinned },
      { to: "/alerts", key: "alerts", icon: Bell },
    ],
  },
  {
    key: "community",
    items: [
      { to: "/report-site", key: "reportSite", icon: Megaphone },
      { to: "/prevention", key: "prevention", icon: BookOpen },
    ],
  },
  {
    key: "insights",
    items: [
      { to: "/performance", key: "performance", icon: Gauge },
      { to: "/open-data", key: "openData", icon: CloudRain },
      { to: "/analytics", key: "analytics", icon: BarChart3 },
      { to: "/reports", key: "reports", icon: FileText },
    ],
  },
  {
    key: "monitoring",
    items: [
      { to: "/monitoring", key: "monitoring", icon: Activity },
      { to: "/water-quality", key: "water", icon: Droplets },
      { to: "/devices", key: "devices", icon: Cpu },
    ],
  },
  {
    key: "ai",
    items: [
      { to: "/detection", key: "detection", icon: ScanSearch },
      { to: "/analyzer", key: "analyzer", icon: ImageUp },
      { to: "/assistant", key: "assistant", icon: Bot },
    ],
  },
  { key: "system", items: [{ to: "/settings", key: "settings", icon: Settings }] },
];

export const NAV_ITEMS = NAV.flatMap((g) => g.items);

export const navLabel = (item: NavItem): TKey => `nav.items.${item.key}.label`;
export const navDesc = (item: NavItem): TKey => `nav.items.${item.key}.desc`;
export const groupLabel = (group: NavGroup): TKey => `nav.groups.${group.key}`;

/** Translation key for the page title shown in the top bar. */
export function titleKeyForPath(path: string): TKey | null {
  if (path.startsWith("/devices/")) return "nav.deviceDetails";
  const item = NAV_ITEMS.find((i) => i.to === path);
  return item ? navLabel(item) : null;
}
