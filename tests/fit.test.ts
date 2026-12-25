import { describe, expect, it } from "vitest";
import { applyMoves, bestSpot, isSawable, KERF, movesOf, planCut, snap, TRIM, type CutPlan, type Sheet } from "@/lib/fit";
import { counterProblem, layoutPieces, type Counter } from "@/lib/layout";

const slab: Sheet = { lot: "S", widthIn: 126, heightIn: 63 };
const counter = (change: Partial<Counter>): Counter => ({ shape: "straight", runs: [96], depth: 25.5, backsplash: false, sinks: 0, cooktops: 0, ...change });
const plain = { veined: false, extraSeams: 0 };

function planOf(result: ReturnType<typeof planCut>): CutPlan {
  if (!result.fits) throw new Error(result.reason);
  return result.plan;
}

/** Every piece is on the slab, inside the trimmed rim, and a saw blade away from its neighbours. */
function expectSound(plan: CutPlan) {
  for (const sheet of plan.sheets) {
    const taken = [...sheet.placements, ...sheet.remnants];
    for (const a of taken) {
      expect(a.x).toBeGreaterThanOrEqual(TRIM);
      expect(a.y).toBeGreaterThanOrEqual(TRIM);
      expect(a.x + a.width).toBeLessThanOrEqual(sheet.widthIn - TRIM);
      expect(a.y + a.height).toBeLessThanOrEqual(sheet.heightIn - TRIM);
      for (const b of taken) {
        if (a === b) continue;
        const apart = a.x + a.width + KERF <= b.x || b.x + b.width + KERF <= a.x || a.y + a.height + KERF <= b.y || b.y + b.height + KERF <= a.y;
        expect(apart).toBe(true);
      }
    }
  }
  expect(plan.sheets.flatMap((s) => s.placements)).toHaveLength(plan.pieces.length);
  expect(plan.area.pieces + plan.area.remnant + plan.area.waste).toBeCloseTo(plan.area.slab);
}

describe("layoutPieces", () => {
  it("shortens the second leg of a corner by the depth of the first", () => {
    const pieces = layoutPieces([counter({ shape: "l", runs: [120, 84] })]);
    expect(pieces.map((p) => [p.id, p.widthIn])).toEqual([["A", 120], ["B", 58.5]]);
  });

  it("numbers seams across the whole job, not per counter", () => {
    const pieces = layoutPieces([counter({ shape: "l", runs: [120, 84] }), counter({ shape: "u", runs: [84, 120, 84] })]);
    expect(new Set(pieces.flatMap((p) => p.joints.map((j) => j.seam)))).toEqual(new Set([1, 2, 3]));
  });

  it("refuses a corner whose leg would have no length left", () => {
    expect(counterProblem(counter({ shape: "l", runs: [120, 30] }))).toMatch("Wall B");
    expect(counterProblem(counter({ shape: "u", runs: [84, 50, 84] }))).toMatch("Wall B");
    expect(counterProblem(counter({ shape: "l", runs: [120, 84] }))).toBeNull();
  });
});

describe("planCut", () => {
  it("cuts an L kitchen with its backsplash from one 126 by 63 slab", () => {
    const pieces = layoutPieces([counter({ shape: "l", runs: [120, 84], backsplash: true, sinks: 1 })]);
    const plan = planOf(planCut(pieces, [slab], plain));
    expect(plan.sheets).toHaveLength(1);
    expect(plan.seams).toBe(1);
    expectSound(plan);
  });

  it("needs a second slab for a large U kitchen, or it says no", () => {
    const pieces = layoutPieces([counter({ shape: "u", runs: [112, 120, 112] })]);
    expect(planCut(pieces, [slab], plain).fits).toBe(false);
    const plan = planOf(planCut(pieces, [slab, { ...slab, lot: "T" }], plain));
    expect(plan.sheets.map((s) => s.lot)).toEqual(["S", "T"]);
    expectSound(plan);
  });

  it("joins a run that is longer than the slab, away from the sink", () => {
    const pieces = layoutPieces([counter({ runs: [150], sinks: 1 })]);
    expect(planCut(pieces, [slab], plain).fits).toBe(false);
    const plan = planOf(planCut(pieces, [slab], { veined: false, extraSeams: 1 }));
    expect(plan.seams).toBe(1);
    const [left, right] = plan.pieces;
    expect(left.widthIn + right.widthIn).toBe(150);
    const [sink] = [...left.cutouts, ...right.cutouts];
    const owner = left.cutouts.length ? left : right;
    expect(sink.atIn - 15).toBeGreaterThanOrEqual(3);
    expect(owner.widthIn - sink.atIn - 15).toBeGreaterThanOrEqual(3);
    expectSound(plan);
  });

  it("does not turn a piece on veined stone", () => {
    const tall: Sheet = { lot: "R", widthIn: 40, heightIn: 80 };
    const pieces = layoutPieces([counter({ shape: "vanity", runs: [60], depth: 22.5 })]);
    expect(planOf(planCut(pieces, [tall], plain)).sheets[0].placements[0].turned).toBe(true);
    expect(planCut(pieces, [tall], { veined: true, extraSeams: 0 }).fits).toBe(false);
  });

  it("rejects a remnant that is one inch too short and says so", () => {
    const pieces = layoutPieces([counter({ shape: "vanity", runs: [60], depth: 22.5 })]);
    expect(planCut(pieces, [{ lot: "R", widthIn: 62, heightIn: 30 }], plain).fits).toBe(true);
    expect(planCut(pieces, [{ lot: "R", widthIn: 61, heightIn: 30 }], plain)).toEqual({ fits: false, reason: "Vanity is 1 in too long for this stone." });
  });

  it("never joins an island", () => {
    const pieces = layoutPieces([counter({ shape: "island", runs: [130], depth: 38 })]);
    expect(planCut(pieces, [slab], { veined: false, extraSeams: 2 }).fits).toBe(false);
  });

  it("keeps a leftover only when a vanity can still be cut from it", () => {
    const one = planOf(planCut(layoutPieces([counter({ runs: [120] })]), [slab], plain));
    expect(one.sheets[0].remnants).toEqual([{ x: 1, y: 26.75, width: 124, height: 35.25 }]);
    const two = planOf(planCut(layoutPieces([counter({ shape: "galley", runs: [120, 120] })]), [slab], plain));
    expect(two.sheets[0].remnants).toEqual([]);
  });
});

describe("moving pieces by hand", () => {
  const plan = planOf(planCut(layoutPieces([counter({ shape: "galley", runs: [60, 50] })]), [slab], plain));
  const at = (pieceId: string, x: number, y: number, turned = false) => ({ pieceId, lot: "S", x, y, turned });
  const moved = (moves: ReturnType<typeof at>[], veined = false) => applyMoves(plan, [slab], moves, veined);

  it("gives the same waste for the plan it started from", () => {
    const same = planOf(applyMoves(plan, [slab], movesOf(plan), false));
    expect(same.area).toEqual(plan.area);
  });

  it("measures the leftover again after a move", () => {
    const worse = planOf(moved([at("A", 1, 20), at("B", 70, 20)]));
    expect(worse.wastePercent).toBeGreaterThan(plan.wastePercent);
    expectSound(worse);
  });

  it("refuses an overlap, a gap thinner than the blade and the rough rim", () => {
    expect(moved([at("A", 1, 1), at("B", 40, 1)]).fits).toBe(false);
    expect(moved([at("A", 1, 1), at("B", 61.1, 1)]).fits).toBe(false);
    expect(moved([at("A", 0.5, 1), at("B", 70, 1)]).fits).toBe(false);
    expect(moved([at("A", 1, 1), at("B", 61.25, 1)]).fits).toBe(true);
  });

  it("refuses a turned piece on veined stone and a piece left out", () => {
    expect(moved([at("A", 1, 1, true), at("B", 60, 1)]).fits).toBe(true);
    expect(moved([at("A", 1, 1, true), at("B", 60, 1)], true).fits).toBe(false);
    expect(moved([at("A", 1, 1)]).fits).toBe(false);
  });

  it("knows a pinwheel cannot be cut from edge to edge", () => {
    const wheel = [
      { x: 0, y: 0, width: 20, height: 10 }, { x: 21, y: 0, width: 10, height: 20 },
      { x: 11, y: 21, width: 20, height: 10 }, { x: 0, y: 11, width: 10, height: 20 },
    ];
    expect(isSawable(wheel)).toBe(false);
    expect(isSawable(wheel.slice(0, 3))).toBe(true);
  });
});

describe("dragging", () => {
  const plan = planOf(planCut(layoutPieces([counter({ shape: "galley", runs: [60, 50] })]), [slab], plain));

  it("settles a piece against its neighbour with room for the blade", () => {
    const neighbour = { x: 1, y: 1, width: 60, height: 25.5 };
    expect(snap({ x: 62.4, y: 1.7, width: 50, height: 25.5 }, slab, [neighbour])).toEqual({ x: 61.25, y: 1 });
    expect(snap({ x: 70.1, y: 30.6, width: 50, height: 20 }, slab, [neighbour])).toEqual({ x: 70, y: 30.5 });
  });

  it("finds room for a turned piece, and none where there is none", () => {
    const [a] = plan.pieces;
    const moves = bestSpot(plan, [slab], a, { lot: "S", turned: true }, false)!;
    expect(applyMoves(plan, [slab], moves, false).fits).toBe(true);
    expect(bestSpot(plan, [slab], a, { lot: "S", turned: true }, true)).toBeNull();
  });
});
