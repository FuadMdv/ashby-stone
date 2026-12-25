import type { CSSProperties } from "react";

const FROM = 24;
const TO = 60;
const INCHES = Array.from({ length: TO - FROM + 1 }, (_, i) => FROM + i);

type WidthRulerProps = { value: number; usual: number; label: string; onChange: (inches: number) => void };

/** A tape measure to drag: one stroke is half an inch, a tall one every half foot. */
export function WidthRuler({ value, usual, label, onChange }: WidthRulerProps) {
  return (
    <div className="ruler" style={{ "--at": (value - FROM) / (TO - FROM) } as CSSProperties}>
      <input type="range" min={FROM} max={TO} step={1} value={value} aria-label={label} aria-valuetext={`${value} inches`} onChange={(event) => onChange(Number(event.target.value))} />
      <div className="ruler-strokes" aria-hidden="true">
        {INCHES.flatMap((inch) => [inch, inch + 0.5]).filter((inch) => inch <= TO).map((inch) => (
          <i key={inch} data-on={inch <= value || undefined} data-tall={inch % 6 === 0 || undefined} data-half={inch % 1 !== 0 || undefined}>
            {inch % 6 === 0 && <span>{inch}</span>}
          </i>
        ))}
      </div>
      <output>{value} in{value === usual && <small>usual width</small>}</output>
    </div>
  );
}
