import { useTranslation } from "@/lib/i18n";
import { RISK_COLORS } from "@/lib/status";
import type { RiskAssessment } from "@/types";
import { Notice, RiskBadge } from ".";

/** Gauge + per-factor contributions for the transparent placeholder risk score. */
export function RiskGauge({ score, level, size = 120 }: { score: number; level: keyof typeof RISK_COLORS; size?: number }) {
  const r = 42;
  const c = Math.PI * r;
  const pct = Math.min(100, Math.max(0, score)) / 100;
  return (
    <div className="relative" style={{ width: size, height: size * 0.62 }}>
      <svg viewBox="0 0 100 58" className="h-full w-full">
        <path d="M8 52 A42 42 0 0 1 92 52" fill="none" stroke="var(--muted)" strokeWidth="9" strokeLinecap="round" />
        <path d="M8 52 A42 42 0 0 1 92 52" fill="none" stroke={RISK_COLORS[level]} strokeWidth="9" strokeLinecap="round"
          strokeDasharray={`${c * pct} ${c}`} style={{ transition: "stroke-dasharray .6s ease" }} />
      </svg>
      <div className="absolute inset-x-0 bottom-0 text-center">
        <p className="text-2xl font-bold tabular-nums leading-none">{Math.round(score)}</p>
        <p className="text-[10px] text-muted-foreground">/ 100</p>
      </div>
    </div>
  );
}

export function RiskBreakdown({ risk, compact = false }: { risk: RiskAssessment; compact?: boolean }) {
  const factors = compact ? [...risk.factors].sort((a, b) => b.points - a.points).slice(0, 5) : risk.factors;
  const { tx, num } = useTranslation();
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4">
        <RiskGauge score={risk.score} level={risk.level} />
        <div>
          <RiskBadge level={risk.level} />
          <p className="mt-1.5 text-xs text-muted-foreground">Model: {risk.model}</p>
        </div>
      </div>
      <ul className="space-y-2.5">
        {factors.map((f) => (
          <li key={f.key}>
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium">{tx(`riskFactors.${f.key}`, f.label)}</span>
              <span className="tabular-nums text-muted-foreground">{num(f.points)} / {num(f.weight)}</span>
            </div>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted">
              <div className="h-full rounded-full bg-gradient-to-r from-emerald-500 via-amber-500 to-red-500" style={{ width: `${(f.points / f.weight) * 100}%`, transition: "width .5s" }} />
            </div>
            {!compact && <p className="mt-0.5 text-[11px] text-muted-foreground">{f.explanation}</p>}
          </li>
        ))}
      </ul>
      <Notice tone="amber"><span className="text-xs">{risk.disclaimer}</span></Notice>
    </div>
  );
}
