import { describe, expect, it } from "vitest";
import { TODAY } from "@/lib/clock";
import { seed } from "@/lib/data/seed";
import { isActive } from "@/lib/holds";
import { jobPlan } from "@/lib/job-plan";
import { layoutPieces, type Counter } from "@/lib/layout";
import { matchStones, offerOnLot } from "@/lib/match";
import { holdRows, publicStone, slabRows } from "@/lib/yard";

const yard = seed();
const vanity: Counter = { shape: "vanity", runs: [49], depth: 22.5, backsplash: false, sinks: 1, cooktops: 0 };

describe("sample yard", () => {
  it("has no quote or job that does not fit its slabs", () => {
    for (const { pieces, lots } of [...yard.quotes, ...yard.jobs]) {
      const slabs = lots.map((lot) => yard.slabs.find((slab) => slab.lot === lot)!);
      const stone = yard.stones.find((s) => s.id === slabs[0].stoneId)!;
      const { best } = jobPlan(pieces, slabs, stone, { sizes: [], moves: null });
      expect(best?.sheets.map((sheet) => sheet.lot)).toEqual(lots);
    }
  });

  it("never books one slab twice", () => {
    const taken = [...yard.jobs.filter((job) => !job.doneOn).flatMap((job) => job.lots), ...yard.holds.filter((h) => isActive(h, TODAY)).map((h) => h.lot)];
    expect(new Set(taken).size).toBe(taken.length);
    expect(new Set(yard.slabs.map((slab) => slab.lot)).size).toBe(yard.slabs.length);
  });
});

describe("what each role receives", () => {
  it("keeps cost away from sales and customers, down to the JSON", () => {
    expect(JSON.stringify(slabRows(yard, "sales"))).not.toMatch(/cost/i);
    expect(JSON.stringify(yard.stones.map(publicStone))).not.toMatch(/cost/i);
    expect(slabRows(yard, "yard")[0].costCents).toBeGreaterThan(0);
  });

  it("keeps customers' emails with sales", () => {
    expect(JSON.stringify(holdRows(yard, "yard"))).not.toContain("@");
    expect(JSON.stringify(holdRows(yard, "sales"))).toContain("@");
  });

  it("tells a customer nothing about who holds a slab", () => {
    const answer = JSON.stringify([matchStones(yard, layoutPieces([vanity])), offerOnLot(yard, "2246", layoutPieces([vanity]))]);
    for (const { customer } of yard.holds) expect(answer).not.toContain(customer);
    expect(answer).not.toMatch(/costSqft|costCents/);
  });
});

describe("matchStones", () => {
  it("offers a remnant only where it is cheaper, and says what a full slab costs", () => {
    const { matches } = matchStones(yard, layoutPieces([vanity]));
    const carrara = matches.find((match) => match.stone.id === "carrara")!;
    expect(carrara.best).toMatchObject({ lots: ["R-114"], isRemnant: true });
    expect(carrara.fullSlabCents).toBeGreaterThan(carrara.best.totalCents);
    for (const { best, fullSlabCents } of matches) if (fullSlabCents !== null) expect(best.isRemnant).toBe(true);
  });

  it("never offers a slab that is held or booked", () => {
    const lots = matchStones(yard, layoutPieces([vanity])).matches.flatMap((match) => match.best.lots);
    for (const lot of ["R-118", "R-124", "R-109", "2231", "2246"]) expect(lots).not.toContain(lot);
  });

  it("gives a reason for every stone that does not fit", () => {
    const island: Counter = { shape: "island", runs: [122], depth: 40, backsplash: false, sinks: 0, cooktops: 0 };
    const { matches, misses } = matchStones(yard, layoutPieces([island]));
    expect(matches.length + misses.length).toBe(yard.stones.length);
    expect(misses.find((miss) => miss.stoneName === "Carrara White")?.reason).toBe("Island is 6 in too long for this stone.");
  });
});
