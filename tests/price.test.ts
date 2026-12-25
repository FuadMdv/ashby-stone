import { describe, expect, it } from "vitest";
import { layoutPieces, type Counter } from "@/lib/layout";
import { priceJob } from "@/lib/price";
import { STONES } from "@/lib/data/stones";

const stone = { ...STONES[0], priceSqftCents: 8_950, remnantTier: "premium" as const };
const vanity: Counter = { shape: "vanity", runs: [49], depth: 22.5, backsplash: false, sinks: 1, cooktops: 0 };

describe("priceJob", () => {
  it("adds up to the cent", () => {
    const price = priceJob(layoutPieces([vanity]), stone, false)!;
    // 49 × 22.5 in = 7.7 sq ft; the front and both ends are 94 in = 7.8 ft.
    expect(price.lines.map((line) => line.cents)).toEqual([68_915, 18_480, 12_480, 18_500, 8_470]);
    expect(price.totalCents).toBe(126_845);
  });

  it("uses one fixed price for a remnant", () => {
    const price = priceJob(layoutPieces([vanity]), stone, true)!;
    expect(price.lines[0]).toMatchObject({ label: "Remnant", cents: 32_000 });
  });

  it("has no remnant price for a job larger than the list", () => {
    expect(priceJob(layoutPieces([{ ...vanity, shape: "galley", runs: [120, 120], depth: 25.5 }]), stone, true)).toBeNull();
  });

  it("does not charge more after a run is joined from two parts", () => {
    const [run] = layoutPieces([{ ...vanity, shape: "straight", runs: [120], depth: 25.5 }]);
    const half = { ...run, widthIn: 60, edgeIn: 60, cutouts: [] };
    expect(priceJob([half, { ...half, cutouts: run.cutouts }], stone, false)!.totalCents).toBe(priceJob([run], stone, false)!.totalCents);
  });
});
