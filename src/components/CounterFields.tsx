"use client";

import { Minus, Plus } from "lucide-react";
import type { DraftCounter } from "@/lib/ai/reading";
import { standardCounter } from "@/lib/draft-counter";
import { LIMITS, SHAPE_INFO, SHAPES } from "@/lib/layout";
import { ShapePlan } from "./ShapePlan";

type LengthFieldProps = { label: string; value: number | null; onChange: (value: number | null) => void };

export function LengthField({ label, value, onChange }: LengthFieldProps) {
  return (
    <label className="field" data-missing={value === null || undefined}>
      <span>{label}, in</span>
      <input type="number" inputMode="decimal" step="0.25" value={value ?? ""} onChange={(e) => onChange(e.target.value === "" ? null : Number(e.target.value))} />
    </label>
  );
}

function CountField({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) {
  return (
    <div className="count">
      <span>{label}</span>
      <button type="button" className="btn" aria-label={`Fewer: ${label}`} disabled={value === 0} onClick={() => onChange(value - 1)}><Minus /></button>
      <b>{value}</b>
      <button type="button" className="btn" aria-label={`More: ${label}`} disabled={value === LIMITS.cutouts} onClick={() => onChange(value + 1)}><Plus /></button>
    </div>
  );
}

type CounterFieldsProps = { counter: DraftCounter; onChange: (counter: DraftCounter) => void };

/** A new shape starts with its usual sizes. */
export function ShapeButtons({ counter, onChange }: CounterFieldsProps) {
  return (
    <div className="shapes" role="group" aria-label="Shape">
      {SHAPES.map((shape) => {
        const standard = standardCounter(shape);
        return (
          <button key={shape} type="button" aria-pressed={shape === counter.shape} onClick={() => onChange(standard)}>
            <ShapePlan shape={shape} runs={standard.runs} depth={standard.depth} width={48} height={34} />
            {SHAPE_INFO[shape].name}
          </button>
        );
      })}
    </div>
  );
}

/** What is cut into the counter or stands behind it. */
export function CounterExtras({ counter, onChange }: CounterFieldsProps) {
  const change = (part: Partial<DraftCounter>) => onChange({ ...counter, ...part });
  return (
    <>
      <CountField label="Sinks" value={counter.sinks} onChange={(sinks) => change({ sinks })} />
      <CountField label="Cooktops" value={counter.cooktops} onChange={(cooktops) => change({ cooktops })} />
      {counter.shape !== "island" && (
        <label className="check">
          <input type="checkbox" checked={counter.backsplash} onChange={(e) => change({ backsplash: e.target.checked })} />
          Backsplash, 4 in high
        </label>
      )}
    </>
  );
}

/** Shape and sizes of one counter, all in one form. */
export function CounterFields({ counter, onChange }: CounterFieldsProps) {
  const info = SHAPE_INFO[counter.shape];
  return (
    <div className="counter-fields">
      <ShapeButtons counter={counter} onChange={onChange} />
      <div className="lengths">
        {info.runs.map((run, i) => (
          <LengthField key={run.label} label={run.label} value={counter.runs[i]} onChange={(value) => onChange({ ...counter, runs: counter.runs.map((old, n) => (n === i ? value : old)) })} />
        ))}
        <LengthField label={info.depthLabel} value={counter.depth} onChange={(depth) => onChange({ ...counter, depth })} />
      </div>
      <CounterExtras counter={counter} onChange={onChange} />
    </div>
  );
}
