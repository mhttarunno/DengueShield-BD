/*
 * Original vector illustration of an Aedes aegypti mosquito (the main dengue vector), three-quarter top view.
 * Field marks drawn on purpose: white-banded legs, a banded abdomen, the white "lyre" on the thorax, a long proboscis
 * and plumed antennae. Wings beat via a CSS rotation about their roots (.ds-wing); with reduced motion they rest.
 */
import { cn } from "@/lib/utils";

/** Leg as a white base stroke with a dark dashed overlay, so it reads as banded. */
function Leg({ d }: { d: string }) {
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} stroke="#e5e7eb" strokeWidth="1.5" />
      <path d={d} stroke="#111827" strokeWidth="1.6" strokeDasharray="5 2.2" />
    </g>
  );
}

export function Mosquito({ className, title }: { className?: string; title?: string }) {
  return (
    <svg viewBox="0 0 160 120" className={cn("overflow-visible", className)} role={title ? "img" : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      <defs>
        <linearGradient id="mq-wing" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#e0f2fe" stopOpacity="0.55" />
          <stop offset="1" stopColor="#a7f3d0" stopOpacity="0.18" />
        </linearGradient>
        <radialGradient id="mq-body" cx="0.4" cy="0.35" r="0.8">
          <stop offset="0" stopColor="#374151" />
          <stop offset="1" stopColor="#0b0f14" />
        </radialGradient>
      </defs>

      {/* legs: three pairs, long and angled like a resting Aedes */}
      <Leg d="M70 62 54 74 34 104" />
      <Leg d="M74 64 66 82 58 112" />
      <Leg d="M80 64 88 84 92 114" />
      <Leg d="M84 62 104 76 132 100" />
      <Leg d="M72 58 50 48 22 40" />
      <Leg d="M84 58 104 46 128 30" />

      {/* wings (behind the body), pivoting at the thorax */}
      <g className="ds-wing ds-wing-l" style={{ transformOrigin: "74px 54px" }}>
        <path d="M74 54C60 36 40 22 18 20 12 30 34 46 74 56Z" fill="url(#mq-wing)" stroke="#bae6fd" strokeOpacity="0.6" strokeWidth="0.6" />
        <path d="M70 52 26 24M66 51 34 36" stroke="#bae6fd" strokeOpacity="0.45" strokeWidth="0.5" fill="none" />
      </g>
      <g className="ds-wing ds-wing-r" style={{ transformOrigin: "82px 54px" }}>
        <path d="M82 54C96 34 116 20 140 18 146 28 124 46 82 56Z" fill="url(#mq-wing)" stroke="#bae6fd" strokeOpacity="0.6" strokeWidth="0.6" />
        <path d="M86 52 132 22M90 51 124 34" stroke="#bae6fd" strokeOpacity="0.45" strokeWidth="0.5" fill="none" />
      </g>

      {/* abdomen with white bands, angled down and back */}
      <g transform="rotate(8 78 84)">
        <ellipse cx="78" cy="84" rx="6.5" ry="20" fill="url(#mq-body)" />
        {[70, 76, 82, 88, 94].map((y) => (
          <path key={y} d={`M${72.2 + (y - 70) * 0.06} ${y}q5.8 2.2 11.6 0`} stroke="#f8fafc" strokeWidth="1.3" fill="none" strokeLinecap="round" opacity="0.9" />
        ))}
      </g>

      {/* thorax with the lyre marking */}
      <ellipse cx="78" cy="58" rx="9" ry="8" fill="url(#mq-body)" />
      <path d="M74 52c-2 3-2 7 1 10M82 52c2 3 2 7-1 10M78 51v12" stroke="#f8fafc" strokeWidth="1" fill="none" strokeLinecap="round" opacity="0.95" />

      {/* head, eye, antennae, palps and proboscis */}
      <circle cx="78" cy="46" r="4.6" fill="url(#mq-body)" />
      <circle cx="76.4" cy="45" r="1.4" fill="#5eead4" opacity="0.8" />
      <g stroke="#d1d5db" strokeWidth="0.6" fill="none" strokeLinecap="round">
        <path d="M76 43 70 32M80 43 86 32" />
        <path d="M71.5 35l-2-1.2M72.5 37l-2.2-.8M84.5 35l2-1.2M83.5 37l2.2-.8" />
      </g>
      <path d="M78 50 78 22" stroke="#111827" strokeWidth="1.2" strokeLinecap="round" transform="rotate(180 78 46)" />
      <path d="M78 50.5V68" stroke="#0b0f14" strokeWidth="1.1" strokeLinecap="round" transform="rotate(180 78 46)" />
    </svg>
  );
}
