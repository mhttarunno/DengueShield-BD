/*
 * DengueShield BD mark.
 * - Shield: protection.
 * - Bangladesh mainland silhouette (Natural Earth outline, see bdGeo.ts).
 * - Red dot at Dhaka's true position: the flag's red sun and the network hub at once, with a radar ring.
 * - A struck-through mosquito on the shield's shoulder: prevention. Omitted when `compact` (favicon sizes).
 * public/favicon.svg is generated from the same geometry (compact form).
 */
import { useId } from "react";
import { cn } from "@/lib/utils";
import { BD_CITIES, BD_LOGO_BOX, BD_LOGO_PATH } from "./bdGeo";

const SHIELD = "M32 2.5 8.5 11.2V29c0 15 9.9 26.6 23.5 32.5C45.6 55.6 55.5 44 55.5 29V11.2L32 2.5Z";
const SHINE = "M32 5.8 11.6 13.4V29c0 6.8 2.2 13 6 18C23.6 27 33.4 13.6 46.8 9.2L32 5.8Z";
/** Map fitted inside the shield: 36 units tall, centred a little above the shield's middle. */
const MAP_H = 36;
const S = MAP_H / BD_LOGO_BOX.h;
const TX = 32 - (BD_LOGO_BOX.x + BD_LOGO_BOX.w / 2) * S;
const TY = 13 - BD_LOGO_BOX.y * S;
const dhaka = BD_CITIES.find((c) => c.id === "dhaka")!;
export const LOGO_GEOMETRY = { shield: SHIELD, shine: SHINE, mapTransform: `translate(${TX.toFixed(2)} ${TY.toFixed(2)}) scale(${S.toFixed(4)})`, hub: { x: +(TX + dhaka.x * S).toFixed(2), y: +(TY + dhaka.y * S).toFixed(2) } };

/** Aedes-style mosquito glyph (top view) used inside the mark. */
function MiniMosquito() {
  return (
    <g transform="translate(49.5 9.5) rotate(35)">
      <g stroke="#0b3d27" strokeWidth="0.55" strokeLinecap="round" fill="none">
        <path d="M-1 -.6-3.6-2.6M1-.6 3.6-2.6M-1.1.4-3.9.6M1.1.4 3.9.6M-.9 1.4-3 3.6M.9 1.4 3 3.6" />
      </g>
      <ellipse cx="-1.9" cy="-1.6" rx="2.2" ry=".9" transform="rotate(-25 -1.9 -1.6)" fill="#ecfdf5" opacity=".9" />
      <ellipse cx="1.9" cy="-1.6" rx="2.2" ry=".9" transform="rotate(25 1.9 -1.6)" fill="#ecfdf5" opacity=".9" />
      <ellipse cx="0" cy="1.2" rx=".75" ry="3" fill="#0b3d27" />
      <circle cx="0" cy="-2.2" r=".9" fill="#0b3d27" />
    </g>
  );
}

export function BrandMark({ className, title = "DengueShield BD", compact = false }: { className?: string; title?: string; compact?: boolean }) {
  const id = useId();
  const { hub } = LOGO_GEOMETRY;
  return (
    <svg viewBox="0 0 64 64" className={cn("shrink-0 overflow-visible", className)} role="img" aria-label={title}>
      <defs>
        <linearGradient id={`${id}-g`} x1="0.15" y1="0" x2="0.85" y2="1">
          <stop offset="0" stopColor="#14b8a6" />
          <stop offset="0.45" stopColor="#15803d" />
          <stop offset="1" stopColor="#0b3d27" />
        </linearGradient>
        <linearGradient id={`${id}-m`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#d1fae5" />
        </linearGradient>
      </defs>
      <path d={SHIELD} fill={`url(#${id}-g)`} />
      <path d={SHINE} fill="#fff" opacity="0.1" />
      <path d={BD_LOGO_PATH} transform={LOGO_GEOMETRY.mapTransform} fill={`url(#${id}-m)`} />
      <circle cx={hub.x} cy={hub.y} r="4.6" fill="none" stroke="#f42a41" strokeWidth="0.8" opacity="0.6" />
      <circle cx={hub.x} cy={hub.y} r="2.4" fill="#f42a41" />
      {!compact && (
        <>
          <circle cx="49.5" cy="9.5" r="6" fill="#ecfdf5" stroke="#0b3d27" strokeWidth="0.8" />
          <MiniMosquito />
          <path d="M45.4 13.6 53.6 5.4" stroke="#f42a41" strokeWidth="1.5" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}

/** Mark + wordmark. `tone` picks text colours for dark (sidebar, login) or light surfaces. */
export function BrandLogo({ tone = "dark", collapsed = false, subtitle, className }: { tone?: "dark" | "light"; collapsed?: boolean; subtitle?: string; className?: string }) {
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <BrandMark className="size-10 drop-shadow-[0_4px_12px_rgba(20,184,166,0.35)]" compact={collapsed} />
      {!collapsed && (
        <div className="min-w-0 leading-tight">
          <p className={cn("text-base font-bold tracking-tight", tone === "dark" ? "text-white" : "text-foreground")}>
            DengueShield <span className={tone === "dark" ? "text-emerald-400" : "text-primary"}>BD</span>
          </p>
          {subtitle && <p className={cn("text-[11px]", tone === "dark" ? "text-white/60" : "text-muted-foreground")}>{subtitle}</p>}
        </div>
      )}
    </div>
  );
}
