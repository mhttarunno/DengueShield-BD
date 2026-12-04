import { useState } from "react";
import { Switch } from "@/components/ui/primitives";
import type { BoundingBox } from "@/types";

/** Image with placeholder bounding boxes drawn from normalised (0-1) coordinates. */
export function AnnotatedImage({ src, larvae = [], objects = [], alt }: { src: string; larvae?: BoundingBox[]; objects?: BoundingBox[]; alt: string }) {
  const [show, setShow] = useState(true);
  return (
    <div>
      <div className="relative overflow-hidden rounded-lg border bg-muted">
        <img src={src} alt={alt} className="block max-h-[420px] w-full object-contain" />
        {show && (
          <div className="pointer-events-none absolute inset-0">
            {objects.map((b, i) => (
              <div key={`o${i}`} className="absolute rounded-sm border-2 border-sky-400" style={{ left: `${b.x * 100}%`, top: `${b.y * 100}%`, width: `${b.w * 100}%`, height: `${b.h * 100}%` }}>
                <span className="absolute -top-5 left-0 whitespace-nowrap rounded bg-sky-500 px-1 text-[10px] font-semibold text-white">{b.label} {Math.round(b.confidence * 100)}%</span>
              </div>
            ))}
            {larvae.map((b, i) => (
              <div key={`l${i}`} className="absolute rounded-sm border-2 border-amber-400 bg-amber-400/10" style={{ left: `${b.x * 100}%`, top: `${b.y * 100}%`, width: `${b.w * 100}%`, height: `${b.h * 100}%` }}>
                <span className="absolute -top-4 left-0 whitespace-nowrap rounded bg-amber-500 px-1 text-[9px] font-semibold text-white">larva {Math.round(b.confidence * 100)}%</span>
              </div>
            ))}
          </div>
        )}
      </div>
      <label className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
        <Switch checked={show} onCheckedChange={setShow} /> Show placeholder bounding boxes (positions are simulated, not real detections)
      </label>
    </div>
  );
}
