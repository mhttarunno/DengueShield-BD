import { CartesianGrid, Line, LineChart, ReferenceArea, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatDateTime, formatTime } from "@/lib/format";
import type { SensorHistory } from "@/types";

export const tooltipStyle = { background: "var(--card)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12 };

/** Line chart of a sensor's history with the "normal" band shaded. */
export function HistoryChart({ series, height = 280, color = "#146c43", hours = 24 }: { series: SensorHistory; height?: number; color?: string; hours?: number }) {
  const data = series.points.map((p) => ({ t: p.timestamp, v: p.value }));
  const [lo, hi] = series.normal;
  const fmt = (t: string) => (hours > 48 ? new Date(t).toLocaleDateString("en-GB", { day: "2-digit", month: "short" }) : formatTime(t));
  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ left: -10, right: 10, top: 6 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
          <ReferenceArea y1={lo} y2={hi} fill="#10b981" fillOpacity={0.07} ifOverflow="hidden" />
          <XAxis dataKey="t" tickFormatter={fmt} fontSize={11} stroke="var(--muted-foreground)" minTickGap={30} />
          <YAxis fontSize={11} stroke="var(--muted-foreground)" domain={["auto", "auto"]} width={50} />
          <Tooltip contentStyle={tooltipStyle} labelFormatter={(l) => formatDateTime(String(l))} formatter={(v) => [`${v} ${series.unit}`, series.label]} />
          <Line type="monotone" dataKey="v" stroke={color} strokeWidth={2} dot={false} activeDot={{ r: 4 }} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
