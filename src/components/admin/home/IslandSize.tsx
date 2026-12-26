import type { CSSProperties } from "react";
import { photo } from "@/lib/data/stones";
import { LIMITS } from "@/lib/layout";

const FROM = 24;
const TO = LIMITS.depth.max;

type TopInStoneProps = { photoId: string; name: string; lengthIn: number; widthIn: number };

/** The counter from above in the customer's stone. It grows and shrinks with the size next to it. */
export function TopInStone({ photoId, name, lengthIn, widthIn }: TopInStoneProps) {
  return (
    <div className="top-scene" style={{ "--length": lengthIn, "--width": widthIn, "--widest": TO } as CSSProperties}>
      <div className="top-stone" role="img" aria-label={`${lengthIn} by ${widthIn} inches of ${name}`} style={{ backgroundImage: `url("${photo(photoId, 1800)}")` }}>
        <span>{lengthIn} in</span>
        <output>{widthIn} in</output>
      </div>
    </div>
  );
}

type WidthSliderProps = { value: number; usual: number; label: string; onChange: (inches: number) => void };

export function WidthSlider({ value, usual, label, onChange }: WidthSliderProps) {
  return (
    <label className="width-slider">
      <span><b>{value} in</b>{value === usual && <small>usual width</small>}</span>
      <input
        type="range" min={FROM} max={TO} step={1} value={value} aria-label={label} aria-valuetext={`${value} inches`}
        style={{ "--at": `${((value - FROM) / (TO - FROM)) * 100}%` } as CSSProperties} onChange={(event) => onChange(Number(event.target.value))}
      />
    </label>
  );
}
