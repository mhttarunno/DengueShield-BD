import {
  Activity, BarChart3, Bell, BookOpen, Bot, Cpu, Droplets, FileText, ImageUp, LayoutDashboard, MapPinned, ScanSearch, Settings, Target,
  type LucideIcon,
} from "lucide-react";

export interface NavItem { to: string; label: string; icon: LucideIcon; description: string }
export interface NavGroup { label: string; items: NavItem[] }

export const NAV: NavGroup[] = [
  {
    label: "Overview",
    items: [{ to: "/", label: "Overview Dashboard", icon: LayoutDashboard, description: "System-wide dengue surveillance summary" }],
  },
  {
    label: "Monitoring",
    items: [
      { to: "/monitoring", label: "Live Monitoring", icon: Activity, description: "Real-time IoT sensor readings" },
      { to: "/water-quality", label: "Water Quality", icon: Droplets, description: "Water indicators and their limitations" },
      { to: "/devices", label: "Device Management", icon: Cpu, description: "Manage IoT monitoring devices" },
    ],
  },
  {
    label: "Artificial Intelligence",
    items: [
      { to: "/detection", label: "AI Detection", icon: ScanSearch, description: "Larvae, species and container detection" },
      { to: "/analyzer", label: "Image Analysis", icon: ImageUp, description: "Upload an image for AI analysis" },
      { to: "/assistant", label: "AI Health Assistant", icon: Bot, description: "Ask DengueShield AI about dengue" },
    ],
  },
  {
    label: "Field Operations",
    items: [
      { to: "/breeding-sites", label: "Breeding Sites", icon: Target, description: "Manage breeding-site records" },
      { to: "/map", label: "Geographic Surveillance", icon: MapPinned, description: "Interactive risk map of Bangladesh" },
      { to: "/alerts", label: "Alerts & Notifications", icon: Bell, description: "Notification center" },
    ],
  },
  {
    label: "Insights",
    items: [
      { to: "/analytics", label: "Environmental Analytics", icon: BarChart3, description: "Trends and risk assessment" },
      { to: "/reports", label: "Reports & History", icon: FileText, description: "Historical records and exports" },
      { to: "/prevention", label: "Prevention & Awareness", icon: BookOpen, description: "Education and checklists" },
    ],
  },
  {
    label: "System",
    items: [{ to: "/settings", label: "Settings", icon: Settings, description: "Preferences and integrations" }],
  },
];

export const NAV_ITEMS = NAV.flatMap((g) => g.items);

export function titleForPath(path: string): string {
  if (path.startsWith("/devices/")) return "Device Details";
  const item = NAV_ITEMS.find((i) => i.to === path);
  return item?.label ?? "DengueShield BD";
}
