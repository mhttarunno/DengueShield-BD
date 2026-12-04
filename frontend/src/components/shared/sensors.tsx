import {
  CloudRain, Droplets, FlaskConical, Gauge, Hourglass, Ruler, Sprout, Sun, SunDim, SunMedium, Thermometer, ThermometerSun, Waves, Wind, Zap,
  type LucideIcon,
} from "lucide-react";
import { motion } from "motion/react";
import { Card } from "@/components/ui/primitives";
import { formatTime } from "@/lib/format";
import { READING_TEXT } from "@/lib/status";
import { cn } from "@/lib/utils";
import type { SensorDefinition, SensorReading } from "@/types";
import { InfoTip, ReadingBadge } from ".";
import { Sparkline } from "./Sparkline";

export const SENSOR_ICONS: Record<string, LucideIcon> = {
  ph: FlaskConical, water_temp: Thermometer, air_temp: ThermometerSun, humidity: Droplets, turbidity: Waves, water_depth: Ruler,
  light: Sun, sunlight_hours: SunMedium, rainfall: CloudRain, soil_moisture: Sprout, stagnation: Hourglass, uv_index: SunDim,
  conductivity: Zap, dissolved_oxygen: Wind,
};
export const sensorIcon = (key: string) => SENSOR_ICONS[key] ?? Gauge;

const STATUS_COLOR = { normal: "#10b981", warning: "#f59e0b", critical: "#dc2626" };
const SENSOR_STATUS_TEXT = { ok: "Sensor OK", stale: "Stale", no_signal: "No signal", calibration_due: "Calibration due" };

export function ReadingCard({ reading, def, selected, onSelect }: {
  reading: SensorReading; def?: SensorDefinition; selected?: boolean; onSelect?: () => void;
}) {
  const Icon = sensorIcon(reading.key);
  return (
    <motion.div layout>
      <Card
        role={onSelect ? "button" : undefined}
        tabIndex={onSelect ? 0 : undefined}
        onClick={onSelect}
        onKeyDown={(e) => e.key === "Enter" && onSelect?.()}
        className={cn("h-full p-3.5 transition-all", onSelect && "cursor-pointer hover:border-primary/40", selected && "border-primary ring-2 ring-primary/20")}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="flex min-w-0 items-center gap-2 text-sm font-medium">
            <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-accent text-accent-foreground"><Icon className="size-4" /></span>
            <span className="truncate">{reading.label}</span>
          </span>
          {def && <InfoTip text={<><b>{def.description}</b><br />{def.importance}<br /><i>Normal range: {def.normal[0]}–{def.normal[1]} {def.unit}</i></>} />}
        </div>
        <div className="mt-2 flex items-end justify-between gap-2">
          <p className={cn("text-2xl font-semibold tabular-nums", READING_TEXT[reading.status])}>
            {reading.value.toLocaleString()}
            <span className="ml-1 text-xs font-normal text-muted-foreground">{reading.unit}</span>
          </p>
          <ReadingBadge status={reading.status} />
        </div>
        <Sparkline data={reading.trend} color={STATUS_COLOR[reading.status]} />
        <div className="flex items-center justify-between text-[11px] text-muted-foreground">
          <span>{SENSOR_STATUS_TEXT[reading.sensor_status]}</span>
          <span>
            {reading.change !== 0 && <span className={reading.change > 0 ? "text-amber-600" : "text-sky-600"}>{reading.change > 0 ? "▲" : "▼"} {Math.abs(reading.change)} · </span>}
            {formatTime(reading.updated_at, true)}
          </span>
        </div>
      </Card>
    </motion.div>
  );
}
