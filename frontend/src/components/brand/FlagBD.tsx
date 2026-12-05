import { cn } from "@/lib/utils";

/** Bangladesh flag at its official 10:6 ratio, red disc offset toward the hoist. Drawn, so it renders on every OS (Windows shows the 🇧🇩 emoji as letters). */
export function FlagBD({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 12" className={cn("shrink-0 rounded-[2px]", className)} aria-hidden>
      <rect width="20" height="12" fill="#006a4e" />
      <circle cx="9" cy="6" r="4" fill="#f42a41" />
    </svg>
  );
}
