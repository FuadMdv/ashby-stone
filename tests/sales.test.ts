import { describe, expect, it } from "vitest";
import { EXAMPLE } from "@/lib/ai/example";
import { seed } from "@/lib/data/seed";
import { withUsualSizes } from "@/lib/draft-counter";
import { layoutPieces } from "@/lib/layout";
import { priceJob } from "@/lib/price";
import { mondayOf, readContractorMessage, salesByWeek } from "@/lib/sales";

const yard = seed();

describe("money by week", () => {
  const { weeks, all, waiting } = salesByWeek(yard);

  it("adds up to the figures above the chart", () => {
    for (const key of ["quotedCents", "wonCents", "waitingCents"] as const) expect(weeks.reduce((sum, week) => sum + week[key], 0)).toBe(all[key]);
    for (const week of weeks) {
      expect(week.quotes.reduce((sum, quote) => sum + quote.cents, 0)).toBe(week.quotedCents);
      expect(week.wonCents).toBeLessThanOrEqual(week.quotedCents);
    }
    expect(waiting.reduce((sum, quote) => sum + quote.cents, 0)).toBe(all.waitingCents);
  });

  it("starts a week on Monday", () => {
    expect(mondayOf("2026-11-16")).toBe("2026-11-16");
    expect(mondayOf("2026-11-15")).toBe("2026-11-09");
  });

  it("sells an accepted slab only once", () => {
    const sold = yard.quotes.filter((quote) => quote.status === "Accepted").flatMap((quote) => quote.lots);
    expect(new Set(sold).size).toBe(sold.length);
  });
});

describe("the message on the home screen", () => {
  const { counters, openLine, stone, isRemnant, cents } = readContractorMessage(yard)!;
  const priced = (width: number | null) => {
    const pieces = layoutPieces(counters.map((counter) => withUsualSizes({ ...counter, depth: counter.depth ?? width })));
    return priceJob(pieces, stone, isRemnant)!.totalCents;
  };

  it("quotes the sentence with the open size as it was written", () => {
    expect(EXAMPLE.message).toContain(openLine);
    expect(openLine).toContain("how wide");
  });

  it("prices a width from the ruler with the shop's own list", () => {
    expect(priced(null)).toBe(cents);
    expect(priced(38)).toBe(cents);
    expect(priced(30)).toBeLessThan(cents);
  });
});
