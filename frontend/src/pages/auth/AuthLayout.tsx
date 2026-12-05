/*
 * Shared scene for the sign-in and sign-up pages: an illuminated, geographically accurate map of Bangladesh with a
 * simulated surveillance overlay, the animated Bangla motto, an Aedes mosquito under an AI-detection reticle, and a
 * panel that holds the page's form. The map points are illustrative (stated in the map's accessible name), never live data.
 */
import { ShieldCheck } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { type ReactNode, useEffect } from "react";
import { Link } from "react-router-dom";
import { BrandLogo } from "@/components/brand/BrandMark";
import { FlagBD } from "@/components/brand/FlagBD";
import { Mosquito } from "@/components/brand/Mosquito";
import { SurveillanceMap } from "@/components/brand/SurveillanceMap";
import { LanguageToggle } from "@/components/layout/Topbar";
import { useTranslation } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/** Brand voice: always shown in Bengali. */
const MOTTO = "ঝুঁকির আগেই সংকেত, প্রতিরোধেই নতুন বাংলাদেশ।";
const SUPPORTING = "প্রযুক্তির শক্তি আর মানুষের সচেতনতায় ডেঙ্গুর বিরুদ্ধে আমাদের সম্মিলিত অঙ্গীকার।";
const BESIDE_PEOPLE = "বাংলাদেশের জন্য, বাংলাদেশের মানুষের পাশে";
/** Words that get a glowing gradient: the "signal", and Bangladesh (green into the flag's red). */
const HIGHLIGHT: Record<number, string> = {
  2: "from-emerald-200 via-teal-200 to-emerald-300 drop-shadow-[0_0_14px_rgba(52,211,153,0.3)]",
  5: "from-emerald-300 via-emerald-200 to-rose-400 drop-shadow-[0_0_14px_rgba(244,63,94,0.2)]",
};
const ease = [0.16, 1, 0.3, 1] as const;

/** Word-by-word reveal: each word rises out of a soft blur; highlighted words then catch a light sweep. */
function Motto({ className }: { className?: string }) {
  const reduce = useReducedMotion();
  const words = MOTTO.split(" ");
  return (
    <h2 lang="bn" aria-label={MOTTO} className={cn("font-bold leading-[1.35] tracking-normal", className)}>
      {words.map((w, i) => (
        <span key={i} aria-hidden>
          <motion.span className="inline-block"
            initial={reduce ? false : { opacity: 0, y: "0.45em", filter: "blur(10px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            transition={{ delay: 0.35 + i * 0.13, duration: 0.7, ease }}>
            {HIGHLIGHT[i] ? <span className={cn("bg-gradient-to-r bg-clip-text text-transparent", !reduce && "ds-shine", HIGHLIGHT[i])}>{w}</span> : w}
          </motion.span>
          {i === 2 ? <br className="hidden sm:block" /> : " "}
          {i === 2 && <span className="sm:hidden"> </span>}
        </span>
      ))}
    </h2>
  );
}

/** Aedes under a detection reticle; it drifts on a slow loop. Purely illustrative. */
function DetectionDemo({ className }: { className?: string }) {
  const { t } = useTranslation();
  const reduce = useReducedMotion();
  return (
    <div aria-hidden className={cn("pointer-events-none", className)}>
      <motion.div className="relative"
        animate={reduce ? undefined : { x: [0, -22, 10, -8, 0], y: [0, 12, -10, 6, 0], rotate: [0, -5, 4, -2, 0] }}
        transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}>
        <Mosquito className="w-full drop-shadow-[0_10px_18px_rgba(0,0,0,0.5)]" />
        <div className={cn("absolute -inset-2", !reduce && "ds-lock")}>
          {["left-0 top-0 border-l-2 border-t-2 rounded-tl-md", "right-0 top-0 border-r-2 border-t-2 rounded-tr-md",
            "bottom-0 left-0 border-b-2 border-l-2 rounded-bl-md", "bottom-0 right-0 border-b-2 border-r-2 rounded-br-md"].map((c) => (
            <span key={c} className={cn("absolute size-4 border-emerald-300/90", c)} />
          ))}
        </div>
      </motion.div>
      <p className="-ml-16 mt-2 flex w-36 items-start justify-end gap-1.5 text-right text-[10px] leading-snug sm:-mx-6 sm:mt-3 sm:w-auto sm:items-center sm:justify-center sm:text-center xl:-mx-16 xl:whitespace-nowrap font-medium uppercase tracking-wider text-emerald-200/80">
        <span className="hidden size-1.5 shrink-0 rounded-full bg-rose-400 xl:inline-block shadow-[0_0_8px_#fb7185]" /> {t("auth.detection")}
      </p>
    </div>
  );
}

function Backdrop() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(70rem_45rem_at_28%_42%,rgba(16,185,129,0.16),transparent_62%),radial-gradient(55rem_38rem_at_92%_8%,rgba(14,165,233,0.14),transparent_60%),radial-gradient(40rem_28rem_at_85%_100%,rgba(244,42,65,0.08),transparent_70%)]" />
      <div className="ds-drift absolute inset-0 bg-[radial-gradient(32rem_24rem_at_18%_72%,rgba(45,212,191,0.12),transparent_70%),radial-gradient(26rem_20rem_at_70%_30%,rgba(56,189,248,0.08),transparent_70%)]" />
      <div className="absolute inset-0 bg-[linear-gradient(rgba(94,234,212,0.05)_1px,transparent_1px),linear-gradient(90deg,rgba(94,234,212,0.05)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:radial-gradient(ellipse_at_38%_45%,black_15%,transparent_72%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_50%,rgba(0,0,0,0.6))]" />
    </div>
  );
}

/** Shared scene for the sign-in and sign-up pages: map, motto, mosquito, and a panel for the form. */
/** Both pages share one panel width so switching between them doesn't shift the scene; `size="wide"` only tightens the vertical rhythm for longer forms. */
export function AuthLayout({ pageTitle, heading, intro, children, footer, size = "default" }: { pageTitle: string; heading: string; intro: string; children: ReactNode; footer?: ReactNode; size?: "default" | "wide" }) {
  const wide = size === "wide";
  const { t, lang, digits } = useTranslation();
  const reduce = useReducedMotion();

  useEffect(() => {
    const previous = document.title;
    document.title = `${pageTitle} · DengueShield BD`;
    return () => { document.title = previous; };
  }, [pageTitle]);

  const rise = (delay: number) => ({ initial: reduce ? false : { opacity: 0, y: 18 }, animate: { opacity: 1, y: 0 }, transition: { delay, duration: 0.7, ease } } as const);

  return (
    <div className="dark relative min-h-dvh overflow-x-clip bg-[#020d09] text-white [color-scheme:dark]">
      <Backdrop />

      <header className="relative z-20 flex items-center justify-between gap-3 px-5 pt-5 sm:px-8 lg:[@media(max-height:820px)]:pt-3">
        <motion.div {...rise(0)}><BrandLogo subtitle={t("auth.tagline")} /></motion.div>
        <motion.div {...rise(0.15)} className="flex items-center gap-1.5">
          <LanguageToggle />
        </motion.div>
      </header>

      <main className={cn("relative z-10 mx-auto grid w-full max-w-[1500px] grid-cols-[minmax(0,1fr)] items-center gap-6 px-5 pb-6 pt-2 sm:px-8 lg:[@media(max-height:820px)]:pb-3 lg:[@media(max-height:820px)]:pt-1 lg:min-h-[calc(100dvh-9rem)] lg:grid-cols-[minmax(0,1fr)_minmax(24rem,27rem)] lg:gap-14 xl:gap-20")}>
        {/* Stage: motto layered over the map's western edge */}
        <section aria-label={t("auth.mapAlt")} className="relative grid min-w-0 grid-cols-[minmax(0,1fr)] items-center lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1fr)]">
          <div className="relative z-10 order-2 -mt-24 pb-2 sm:-mt-32 lg:order-1 lg:mt-0 lg:-mr-4 lg:pb-0 xl:-mr-24">
            <motion.p {...rise(0.2)} className="mb-4 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-emerald-300/90">
              <span className="h-px w-8 bg-gradient-to-r from-rose-400 to-emerald-300" /> DengueShield BD
            </motion.p>
            <Motto className="text-[1.9rem] sm:text-[2.5rem] lg:text-[1.95rem] xl:text-[2.7rem] 2xl:text-[2.9rem]" />
            <motion.p lang="bn" initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.35, duration: 0.8 }}
              className="mt-5 max-w-xl text-base leading-relaxed text-white/75 sm:text-lg lg:text-base xl:text-lg">
              {SUPPORTING}
            </motion.p>
            {lang === "en" && (
              <motion.p initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.6, duration: 0.8 }} className="mt-3 max-w-xl text-sm italic text-white/50">
                “{t("auth.mottoEn")}” {t("auth.supportingEn")}
              </motion.p>
            )}
          </div>

          <div className="relative order-1 min-w-0 lg:order-2 lg:pl-10 xl:pl-14">
            <div className="relative mx-auto h-[min(62dvh,30rem)] w-fit max-w-full overflow-hidden [mask-image:linear-gradient(to_bottom,black_55%,transparent_96%)] lg:h-[min(80dvh,46rem)] lg:[mask-image:none]">
              <SurveillanceMap lang={lang} title={t("auth.mapAlt")} className="h-full w-auto max-w-full" />
            </div>
            <DetectionDemo className="absolute -right-1 -top-2 w-20 sm:right-[6%] sm:top-2 sm:w-32 lg:right-6 lg:top-[4%] lg:w-28 xl:-right-2 xl:w-36" />
          </div>
        </section>

        {/* Form panel: same surface language as the map (dark glass, hairlines, mono labels) */}
        <motion.section {...rise(0.45)} aria-labelledby="auth-title" className={cn("relative mx-auto w-full lg:max-w-none", wide ? "max-w-[30rem]" : "max-w-[26rem]")}>
          <div className="relative overflow-hidden rounded-2xl border border-white/[0.09] bg-[#051510]/80 shadow-[0_32px_80px_-36px_rgba(0,0,0,0.9),inset_0_1px_0_rgba(255,255,255,0.05)] backdrop-blur-md">
            <span aria-hidden className="absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-emerald-300/55 to-transparent" />
            <div className="flex items-center gap-3 border-b border-white/[0.06] px-6 py-3 sm:px-7 lg:[@media(max-height:820px)]:py-2.5">
              <p className="flex items-center gap-2 font-mono text-[10.5px] font-medium uppercase tracking-[0.16em] text-emerald-300/85">
                <ShieldCheck className="size-3.5" /> {t("auth.secureAccess")}
              </p>
            </div>
            <div className={cn("px-6 sm:px-7", wide ? "pb-5 pt-5 sm:pb-6 lg:[@media(max-height:820px)]:py-4" : "pb-6 pt-6 sm:pb-7")}>
              <div className={wide ? "mb-5 lg:[@media(max-height:820px)]:mb-3.5" : "mb-6"}>
                <h1 id="auth-title" className="text-2xl font-semibold tracking-tight text-white">{heading}</h1>
                <p className={cn("mt-1.5 text-sm leading-relaxed text-white/55", wide && "lg:[@media(max-height:860px)]:hidden")}>{intro}</p>
              </div>
              {children}
            </div>
            {footer && <div className="border-t border-white/[0.06] bg-white/[0.015] px-6 py-3.5 text-center lg:[@media(max-height:820px)]:py-2.5 text-sm text-white/55 sm:px-7">{footer}</div>}
          </div>
        </motion.section>
      </main>

      <motion.footer {...rise(1)} className="relative z-10 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 px-5 pb-5 text-[11px] text-white/55 sm:px-8 lg:justify-between lg:[@media(max-height:820px)]:pb-3">
        <span className="inline-flex items-center gap-2 font-medium text-white/80" lang="bn"><FlagBD className="h-3 w-5" /> {BESIDE_PEOPLE}</span>
        <span>{t("auth.mapSource")} · {t("auth.footer", { year: digits(String(new Date().getFullYear())) })}</span>
      </motion.footer>
    </div>
  );
}

export function AuthSwitchLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link to={to} className="touch-hit rounded font-medium text-emerald-300 underline-offset-4 transition-colors hover:text-emerald-200 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400">
      {children}
    </Link>
  );
}
