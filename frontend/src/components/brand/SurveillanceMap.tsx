/*
 * Illuminated map of Bangladesh (Natural Earth outline, see bdGeo.ts) with a *simulated* surveillance overlay:
 * city beacons at real coordinates, arcs from the Dhaka hub, a radar sweep and a scan line.
 * These are decorative and illustrate the idea of a monitoring network; they are not live data, and the page says so.
 */
import { motion, useReducedMotion } from "motion/react";
import { useId } from "react";
import { cn } from "@/lib/utils";
import { BD_CITIES, BD_HUB, BD_PATH, BD_SIZE } from "./bdGeo";

const PAD = 14; // room for labels and glow outside the outline
const VB = `${-PAD} ${-PAD} ${BD_SIZE.w + PAD * 2} ${BD_SIZE.h + PAD * 2}`;
const hub = BD_CITIES.find((c) => c.id === BD_HUB)!;
/** Label side per city, so labels sit over land or open sea instead of crossing the border. */
const LABEL_LEFT = new Set(["sylhet", "chattogram", "coxsbazar", "cumilla"]);

/** Curved link from the hub: control point lifted perpendicular to the chord. */
function arc(x: number, y: number) {
  const mx = (hub.x + x) / 2, my = (hub.y + y) / 2;
  const dx = x - hub.x, dy = y - hub.y;
  return `M${hub.x} ${hub.y} Q${(mx - dy * 0.22).toFixed(1)} ${(my + dx * 0.22).toFixed(1)} ${x} ${y}`;
}

export function SurveillanceMap({ lang, className, labels = true, title }: { lang: "en" | "bn"; className?: string; labels?: boolean; title: string }) {
  const reduce = useReducedMotion();
  const id = useId().replace(/:/g, "");
  const others = BD_CITIES.filter((c) => c.id !== BD_HUB);
  return (
    <svg viewBox={VB} className={cn("overflow-visible", className)} role="img" aria-label={title}>
      <defs>
        <clipPath id={`${id}-land`}><path d={BD_PATH} /></clipPath>
        <linearGradient id={`${id}-fill`} x1="0" y1="0" x2="0.6" y2="1">
          <stop offset="0" stopColor="#10b981" stopOpacity="0.22" />
          <stop offset="0.55" stopColor="#0d9488" stopOpacity="0.14" />
          <stop offset="1" stopColor="#0ea5e9" stopOpacity="0.12" />
        </linearGradient>
        <pattern id={`${id}-grid`} width="6" height="6" patternUnits="userSpaceOnUse">
          <path d="M6 0H0V6" fill="none" stroke="#5eead4" strokeOpacity="0.12" strokeWidth="0.3" />
        </pattern>
        <linearGradient id={`${id}-sweep`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#34d399" stopOpacity="0" />
          <stop offset="1" stopColor="#34d399" stopOpacity="0.35" />
        </linearGradient>
        <linearGradient id={`${id}-scan`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5eead4" stopOpacity="0" />
          <stop offset="0.85" stopColor="#5eead4" stopOpacity="0.16" />
          <stop offset="1" stopColor="#a7f3d0" stopOpacity="0.5" />
        </linearGradient>
        <filter id={`${id}-glow`} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="1.6" result="b" />
          <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
      </defs>

      {/* range rings around the hub */}
      {[22, 48, 80].map((r) => (
        <circle key={r} cx={hub.x} cy={hub.y} r={r} fill="none" stroke="#5eead4" strokeOpacity="0.12" strokeWidth="0.4" strokeDasharray="1.5 2.5" />
      ))}

      {/* land: soft fill, grid texture, glowing coastline */}
      <motion.g initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1.2 }}>
        <path d={BD_PATH} fill={`url(#${id}-fill)`} />
        <rect x="0" y="0" width={BD_SIZE.w} height={BD_SIZE.h} fill={`url(#${id}-grid)`} clipPath={`url(#${id}-land)`} />
        <path d={BD_PATH} fill="none" stroke="#6ee7b7" strokeOpacity="0.85" strokeWidth="0.7" strokeLinejoin="round" filter={`url(#${id}-glow)`} />
      </motion.g>

      {/* radar sweep and scan line, kept inside the country */}
      {!reduce && (
        <g clipPath={`url(#${id}-land)`}>
          <path className="ds-sweep" style={{ transformOrigin: `${hub.x}px ${hub.y}px` }}
            d={`M${hub.x} ${hub.y} L${hub.x + 170} ${hub.y} A170 170 0 0 0 ${(hub.x + 170 * Math.cos(-0.55)).toFixed(1)} ${(hub.y + 170 * Math.sin(-0.55)).toFixed(1)} Z`}
            fill={`url(#${id}-sweep)`} />
          <rect className="ds-scan" x="0" y="0" width={BD_SIZE.w} height="18" fill={`url(#${id}-scan)`} style={{ transformBox: "view-box" }} />
        </g>
      )}

      {/* links with travelling data pulses */}
      {others.map((c, i) => {
        const d = arc(c.x, c.y);
        return (
          <g key={c.id}>
            <motion.path d={d} fill="none" stroke="#5eead4" strokeOpacity="0.35" strokeWidth="0.5"
              initial={reduce ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.6 + i * 0.08, duration: 0.9, ease: "easeOut" }} />
            {!reduce && <path d={d} fill="none" stroke="#a7f3d0" strokeWidth="1.1" strokeLinecap="round" strokeDasharray="3 217" className="ds-flow" style={{ animationDelay: `${i * 0.35}s` }} />}
          </g>
        );
      })}

      {/* beacons */}
      {BD_CITIES.map((c, i) => {
        const isHub = c.id === BD_HUB;
        const left = LABEL_LEFT.has(c.id);
        return (
          <motion.g key={c.id} initial={reduce ? false : { opacity: 0, scale: 0.4 }} animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.4 + i * 0.07, type: "spring", bounce: 0.4 }} style={{ transformOrigin: `${c.x}px ${c.y}px` }}>
            {!reduce && <circle cx={c.x} cy={c.y} r={isHub ? 4 : 2.6} fill="none" stroke={isHub ? "#fb7185" : "#5eead4"} strokeWidth="0.6" className="ds-ping" style={{ animationDelay: `${(i * 0.43) % 2.6}s` }} />}
            <circle cx={c.x} cy={c.y} r={isHub ? 5.5 : 3.6} fill={isHub ? "#f43f5e" : "#2dd4bf"} opacity="0.22" />
            <circle cx={c.x} cy={c.y} r={isHub ? 2.4 : 1.5} fill={isHub ? "#fb7185" : "#a7f3d0"} filter={`url(#${id}-glow)`} />
            {labels && (
              <text x={c.x + (left ? -4.5 : 4.5)} y={c.y + 1.6} textAnchor={left ? "end" : "start"} fontSize={isHub ? 5.6 : 4.6}
                fontWeight={isHub ? 700 : 500} fill={isHub ? "#fecdd3" : "#ccfbf1"} fillOpacity={isHub ? 1 : 0.8}
                style={{ paintOrder: "stroke", stroke: "#03140e", strokeWidth: 1.6, strokeOpacity: 0.7 }} lang={lang}>
                {lang === "bn" ? c.bn : c.en}
              </text>
            )}
          </motion.g>
        );
      })}
    </svg>
  );
}
