/* Lightweight SVG illustrations used as image placeholders (no external assets). */
import {
  Bath, Beer, Building2, CircleDot, Construction, Container, Droplets, Flower2, Milk, Package, Waves, Box, type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

/** Stylised mosquito drawing; striped legs for Aedes species. */
export function MosquitoIllustration({ species, color = "#0f172a", className }: { species: string; color?: string; className?: string }) {
  const striped = species.startsWith("aedes");
  const angled = species === "anopheles";
  const legs = [
    [40, 52, 18, 78], [46, 54, 32, 84], [54, 54, 68, 84], [60, 52, 82, 78], [44, 50, 14, 58], [56, 50, 86, 58],
  ];
  return (
    <svg viewBox="0 0 100 100" className={cn("h-full w-full", className)} role="img" aria-label={`Illustration of ${species.replace("_", " ")}`}>
      <defs>
        <radialGradient id={`bg-${species}`} cx="50%" cy="40%" r="70%">
          <stop offset="0" stopColor="#ecfdf5" />
          <stop offset="1" stopColor="#d1fae5" />
        </radialGradient>
      </defs>
      <rect width="100" height="100" rx="12" fill={`url(#bg-${species})`} />
      <g transform={angled ? "rotate(-25 50 50)" : undefined}>
        <ellipse cx="34" cy="36" rx="16" ry="7" fill="#cbd5e1" opacity="0.75" transform="rotate(-25 34 36)" />
        <ellipse cx="66" cy="36" rx="16" ry="7" fill="#cbd5e1" opacity="0.75" transform="rotate(25 66 36)" />
        {legs.map(([x1, y1, x2, y2], i) => (
          <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={color} strokeWidth="1.6" strokeDasharray={striped ? "3 2" : undefined} strokeLinecap="round" />
        ))}
        {striped && legs.map(([x1, y1, x2, y2], i) => (
          <line key={`w${i}`} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#fff" strokeWidth="1.6" strokeDasharray="2 3" strokeDashoffset="3" strokeLinecap="round" />
        ))}
        <ellipse cx="50" cy="46" rx="6" ry="7" fill={color} />
        {species === "aedes_aegypti" && <path d="M47 42 q3 4 0 8 M53 42 q-3 4 0 8" stroke="#fff" strokeWidth="1" fill="none" />}
        {species === "aedes_albopictus" && <line x1="50" y1="40" x2="50" y2="52" stroke="#fff" strokeWidth="1.4" />}
        <ellipse cx="50" cy="66" rx="4.5" ry="13" fill={color} />
        {striped && [58, 63, 68, 73].map((y) => <line key={y} x1="45.8" x2="54.2" y1={y} y2={y} stroke="#fff" strokeWidth="1.1" />)}
        <circle cx="50" cy="36" r="4" fill={color} />
        <line x1="50" y1="33" x2="50" y2="20" stroke={color} strokeWidth="1.2" />
        <line x1="48" y1="34" x2="42" y2="24" stroke={color} strokeWidth="0.9" />
        <line x1="52" y1="34" x2="58" y2="24" stroke={color} strokeWidth="0.9" />
      </g>
    </svg>
  );
}

const CATEGORY_ICONS: Record<string, LucideIcon> = {
  flower_pot: Flower2, bucket: Bath, tire: CircleDot, drain: Waves, water_tank: Container, plastic_container: Package,
  coconut_shell: Milk, bottle: Beer, puddle: Droplets, open_water_storage: Container, construction_site: Construction, other: Box,
};
const CATEGORY_TINTS: Record<string, string> = {
  flower_pot: "from-rose-100 to-emerald-100", bucket: "from-sky-100 to-blue-100", tire: "from-slate-200 to-zinc-300",
  drain: "from-stone-200 to-emerald-100", water_tank: "from-cyan-100 to-sky-200", plastic_container: "from-indigo-100 to-sky-100",
  coconut_shell: "from-amber-100 to-orange-100", bottle: "from-lime-100 to-emerald-100", puddle: "from-sky-100 to-teal-100",
  open_water_storage: "from-blue-100 to-cyan-100", construction_site: "from-orange-100 to-amber-200", other: "from-gray-100 to-gray-200",
};

export function categoryIcon(category: string): LucideIcon {
  return CATEGORY_ICONS[category] ?? Building2;
}

/** Placeholder for a breeding-site source photo. */
export function SiteImage({ category, label, className }: { category: string; label?: string; className?: string }) {
  const Icon = categoryIcon(category);
  return (
    <div className={cn("relative flex items-center justify-center overflow-hidden rounded-lg bg-gradient-to-br dark:opacity-80", CATEGORY_TINTS[category] ?? CATEGORY_TINTS.other, className)}>
      <Icon className="size-1/3 text-slate-700/70" strokeWidth={1.4} />
      <span className="absolute bottom-1.5 left-1.5 rounded bg-white/80 px-1.5 py-0.5 text-[10px] font-medium text-slate-700">{label ?? "Source image placeholder"}</span>
    </div>
  );
}
