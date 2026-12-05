/* Shared styling for the auth forms, tuned for the dark auth scene. */
export const fieldCls =
  "h-11 rounded-lg border-white/10 bg-white/[0.035] pl-10 text-[15px] text-white shadow-none placeholder:text-white/45 hover:border-white/20 focus-visible:border-emerald-400/70 focus-visible:bg-white/[0.06] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-emerald-400/15 aria-[invalid=true]:border-rose-400/70 aria-[invalid=true]:focus-visible:ring-rose-400/15";
export const iconCls =
  "pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-white/35 transition-colors duration-200 group-focus-within:text-emerald-300";
export const labelCls = "text-[13px] text-white/80";
export const errorCls = "text-xs text-rose-300";
export const submitCls =
  "group h-11 w-full rounded-lg text-sm font-semibold shadow-[0_8px_24px_-12px_rgba(16,185,129,0.7),inset_0_1px_0_rgba(255,255,255,0.18)] focus-visible:ring-4 focus-visible:ring-emerald-400/25 focus-visible:ring-offset-0";
/** Fields arrive one after another once the panel has settled. */
export const fieldItem = { hidden: { opacity: 0, y: 8 }, show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: [0.16, 1, 0.3, 1] as const } } };
export const fieldStagger = { show: { transition: { staggerChildren: 0.05, delayChildren: 0.55 } } };
