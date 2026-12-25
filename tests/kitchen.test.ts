import { describe, expect, it } from "vitest";
import { standardCounter } from "@/lib/draft-counter";
import { planCut } from "@/lib/fit";
import { assembleKitchen } from "@/lib/kitchen";
import { layoutPieces, SHAPES } from "@/lib/layout";
import { outlines, reachOf } from "@/lib/plan";

type Matrix = number[];
const move = ([a, b, c, d, x, y]: Matrix, px: number, py: number) => [a * px + c * py + x, b * px + d * py + y];
const near = (value: number) => Math.round(value * 100) / 100 + 0;

const sheets = [{ lot: "S", widthIn: 128, heightIn: 72 }, { lot: "T", widthIn: 128, heightIn: 72 }];

describe("the kitchen put together from its pieces", () => {
  it.each(SHAPES)("covers the whole %s counter and nothing else", (shape) => {
    const counter = standardCounter(shape);
    const result = planCut(layoutPieces([counter]), sheets, { veined: false, extraSeams: 2 });
    if (!result.fits) throw new Error(result.reason);
    const { parts } = assembleKitchen(counter, result.plan.sheets);

    const outline = outlines(shape, counter.runs, counter.depth);
    const corners = parts.map((part) => [move(part.toKitchen, 0, 0), move(part.toKitchen, part.widthIn, part.depthIn)]);
    expect(reachOf(corners as [number, number][][]).map(near)).toEqual(reachOf(outline).map(near));

    // The parts have the area of the outline, so none is missing and none overlaps.
    const area = (points: number[][]) => Math.abs(points.reduce((sum, [x, y], i) => { const [nx, ny] = points[(i + 1) % points.length]; return sum + x * ny - nx * y; }, 0)) / 2;
    expect(parts.reduce((sum, part) => sum + part.widthIn * part.depthIn, 0)).toBeCloseTo(outline.reduce((sum, points) => sum + area(points), 0));
  });

  it("shows each piece the part of the slab it is cut from", () => {
    const counter = standardCounter("l");
    const result = planCut(layoutPieces([counter]), sheets, { veined: false, extraSeams: 0 });
    if (!result.fits) throw new Error(result.reason);
    const { parts } = assembleKitchen(counter, result.plan.sheets);
    for (const part of parts) {
      const place = result.plan.sheets.flatMap((sheet) => sheet.placements).find((p) => p.pieceId === part.id)!;
      const ends = [move(part.fromSlab, place.x, place.y), move(part.fromSlab, place.x + place.width, place.y + place.height)];
      const span = (axis: number) => [Math.min(ends[0][axis], ends[1][axis]), Math.max(ends[0][axis], ends[1][axis])].map(near);
      expect([span(0), span(1)]).toEqual([[0, part.widthIn], [0, part.depthIn]]);
    }
  });

  it("never mirrors the stone", () => {
    for (const shape of SHAPES) {
      const counter = standardCounter(shape);
      const result = planCut(layoutPieces([counter]), sheets, { veined: false, extraSeams: 2 });
      if (!result.fits) throw new Error(result.reason);
      for (const { fromSlab, toKitchen } of assembleKitchen(counter, result.plan.sheets).parts) {
        for (const [a, b, c, d] of [fromSlab, toKitchen]) expect(a * d - b * c).toBe(1);
      }
    }
  });
});
