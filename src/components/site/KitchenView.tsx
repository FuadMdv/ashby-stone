import type { CSSProperties } from "react";
import type { DraftCounter } from "@/lib/ai/reading";
import type { SheetPlan } from "@/lib/fit";
import { assembleKitchen, WALL_SIDES, type KitchenOpening } from "@/lib/kitchen";
import { LIMITS, SHAPE_INFO, type Counter } from "@/lib/layout";
import { outlines, reachOf } from "@/lib/plan";
import type { PublicStone } from "@/lib/yard";

type KitchenViewProps = {
  counter: Counter;
  sheets: SheetPlan[];
  /** Without a stone only the outline is drawn. */
  stone?: PublicStone;
  /** With this the length of each wall can be typed right beside it. */
  editing?: { draft: DraftCounter; onChange: (draft: DraftCounter) => void };
};

/** The finished counter from above, in the very stone it would be cut from. */
export function KitchenView({ counter, sheets, stone, editing }: KitchenViewProps) {
  const { parts, openings } = assembleKitchen(counter, sheets);
  const outline = outlines(counter.shape, counter.runs, counter.depth);
  const [width, depth] = reachOf(outline);

  return (
    <div className="kitchen" data-editing={editing ? true : undefined} style={{ "--ratio": width / depth } as CSSProperties}>
      <svg viewBox={`0 0 ${width} ${depth}`} role="img" aria-label={`${SHAPE_INFO[counter.shape].name}${stone ? ` in ${stone.name}` : ""}, seen from above`}>
        {!stone && outline.map((points, i) => <polygon key={i} className="kitchen-bare" points={points.join(" ")} />)}
        {stone && parts.map((part) => {
          const slab = { width: part.sheet.widthIn, height: part.sheet.heightIn, preserveAspectRatio: "xMidYMid slice" };
          return (
            <g key={part.id} transform={`matrix(${part.toKitchen.join(" ")})`}>
              <svg width={part.widthIn} height={part.depthIn} overflow="hidden">
                <g transform={`matrix(${part.fromSlab.join(" ")})`}>
                  {/* The small photograph is already there and fills the gap until the large one arrives. */}
                  <image href={stone.photo} {...slab} />
                  <image href={stone.largePhoto} {...slab} />
                </g>
              </svg>
              <rect className="kitchen-edge" width={part.widthIn} height={part.depthIn} />
            </g>
          );
        })}
        {openings.map((opening, i) => <Opening key={i} {...opening} />)}
      </svg>
      {editing && WALL_SIDES[counter.shape].map((side, i) => {
        const { draft, onChange } = editing;
        const { label } = SHAPE_INFO[counter.shape].runs[i];
        const middle = `${(counter.runs[i] / 2 / (side === "top" || side === "bottom" ? width : depth)) * 100}%`;
        return (
          <label key={label} className="wall-size" data-side={side} style={{ "--middle": middle } as CSSProperties}>
            <input
              type="number" inputMode="decimal" step="0.25" min={LIMITS.run.min} max={LIMITS.run.max} aria-label={`${label}, in`} value={draft.runs[i] ?? ""}
              onChange={(e) => onChange({ ...draft, runs: draft.runs.map((run, n) => (n !== i ? run : e.target.value === "" ? null : Number(e.target.value))) })}
            />
            in
          </label>
        );
      })}
    </div>
  );
}

function Opening({ kind, x, y, width, depth, toKitchen }: KitchenOpening) {
  const burners = [[0.27, 0.3], [0.73, 0.3], [0.27, 0.7], [0.73, 0.7]];
  return (
    <g className={`kitchen-${kind}`} transform={`matrix(${toKitchen.join(" ")}) translate(${x} ${y})`}>
      <rect width={width} height={depth} rx={kind === "sink" ? 2.5 : 1} />
      {kind === "sink" ? <circle cx={width / 2} cy={depth / 2} r={1.3} /> : burners.map(([across, down], i) => <circle key={i} cx={across * width} cy={down * depth} r={3.2} />)}
    </g>
  );
}
