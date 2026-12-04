import { CircleHelp, Container, CupSoda, Disc3, Droplets, Flower2, HardHat, Nut, PaintBucket, Waves, type LucideIcon } from "lucide-react";
import type { CitizenReportResponse } from "@/types";

/** Breeding sources offered on the citizen form (keys match the backend catalog). */
export const CITIZEN_CATEGORIES: { key: "flower_pot" | "tire" | "bucket" | "water_tank" | "construction_site" | "drain" | "plastic_container" | "coconut_shell" | "puddle" | "other"; icon: LucideIcon }[] = [
  { key: "flower_pot", icon: Flower2 },
  { key: "tire", icon: Disc3 },
  { key: "bucket", icon: PaintBucket },
  { key: "water_tank", icon: Container },
  { key: "construction_site", icon: HardHat },
  { key: "drain", icon: Waves },
  { key: "plastic_container", icon: CupSoda },
  { key: "coconut_shell", icon: Nut },
  { key: "puddle", icon: Droplets },
  { key: "other", icon: CircleHelp },
];

export const MAX_PHOTO_MB = 8;
export const PHOTO_TYPES: Record<string, string[]> = { "image/jpeg": [".jpg", ".jpeg"], "image/png": [".png"], "image/webp": [".webp"] };
export const BD_BOUNDS = { latMin: 20.5, latMax: 26.7, lngMin: 88.0, lngMax: 92.7 };
export const TRACKING_RE = /^CR-\d{4,}$/i;

/* Reports submitted from this browser, so citizens can re-check them without retyping the ID.
   Only the tracking ID, site ID, category and date are kept - never contact details. */
const RECENT_KEY = "dsb-my-reports";
export interface RecentReport { tracking_id: string; site_id: string; category: string; submitted_at: string }

export function loadRecentReports(): RecentReport[] {
  try {
    const v = JSON.parse(localStorage.getItem(RECENT_KEY) || "[]");
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

export function rememberReport(r: CitizenReportResponse) {
  const entry: RecentReport = { tracking_id: r.tracking_id, site_id: r.site_id, category: r.report.category, submitted_at: r.submitted_at };
  const next = [entry, ...loadRecentReports().filter((x) => x.tracking_id !== r.tracking_id)].slice(0, 5);
  localStorage.setItem(RECENT_KEY, JSON.stringify(next));
}
