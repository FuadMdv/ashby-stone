import { inches } from "@/lib/inches";
import { SHAPE_INFO, type Shape } from "@/lib/layout";
import { outlines, reachOf, type Point } from "@/lib/plan";

type ShapePlanProps = {
  shape: Shape;
  runs: number[];
  depth: number;
  width: number;
  height: number;
  /** Writes the wall letters and lengths around the outline. */
  labelled?: boolean;
  /** Sizes nobody has given yet: drawn at a usual size, but written as "?". Turns on the label for the depth. */
  open?: { runs: boolean[]; depth: boolean };
};

const LABEL_SPACE = { x: 62, y: 28 };

export function ShapePlan({ shape, runs, depth, width, height, labelled, open }: ShapePlanProps) {
  const parts = outlines(shape, runs, depth);
  const reach = reachOf(parts);
  const space = labelled ? LABEL_SPACE : { x: 2, y: 2 };
  const scale = Math.min((width - 2 * space.x) / reach[0], (height - 2 * space.y) / reach[1]);
  const left = (width - reach[0] * scale) / 2;
  const top = (height - reach[1] * scale) / 2;
  const at = ([x, y]: Point) => `${left + x * scale},${top + y * scale}`;
  const [a, b, c] = runs.map((run, i) => (open?.runs[i] ? "? in" : `${inches(run)} in`));
  const isOpen = (i: number) => (open?.runs[i] ? "is-open" : undefined);
  /** A galley has two parts, and only the one without a size is open. */
  const isPartOpen = (i: number) => !!open && (open.depth || (parts.length > 1 ? open.runs[i] : open.runs.includes(true)));
  const above = { x: width / 2, y: top - 10, textAnchor: "middle" } as const;
  const onRight = (length: number) => ({ x: left + reach[0] * scale + 10, y: top + (length * scale) / 2 + 5, textAnchor: "start" }) as const;
  const onLeft = (length: number) => ({ x: left - 10, y: top + (length * scale) / 2 + 5, textAnchor: "end" }) as const;

  return (
    <svg className="shape-plan" width={width} height={height} viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`${SHAPE_INFO[shape].name}, seen from above`}>
      {parts.map((part, i) => <polygon key={i} points={part.map(at).join(" ")} data-open={isPartOpen(i) || undefined} />)}
      {labelled && (
        <>
          <text {...above} className={isOpen(shape === "u" ? 1 : 0)}>{shape === "u" ? b : a}</text>
          {shape === "l" && <text {...onRight(runs[1])} className={isOpen(1)}>{b}</text>}
          {shape === "u" && <text {...onLeft(runs[0])} className={isOpen(0)}>{a}</text>}
          {shape === "u" && <text {...onRight(runs[2])} className={isOpen(2)}>{c}</text>}
          {open && shape !== "u" && <text {...onLeft(depth)} className={open.depth ? "is-open" : undefined}>{open.depth ? "? in" : `${inches(depth)} in`}</text>}
          {shape === "galley" && <text x={width / 2} y={top + reach[1] * scale + 20} textAnchor="middle" className={isOpen(1)}>{b}</text>}
        </>
      )}
    </svg>
  );
}
