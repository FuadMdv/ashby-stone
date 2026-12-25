import { describe, expect, it } from "vitest";
import { lengthsIn } from "@/lib/ai/numbers";
import { counterFromQuery, counterToQuery, standardCounter } from "@/lib/draft-counter";

describe("lengthsIn", () => {
  it.each([
    ["10 ft", 120],
    [`7'6"`, 90],
    ["8 ft 4 in", 100],
    [`25 1/2" deep`, 25.5],
    ["25½ in", 25.5],
    ["61 inches", 61],
    ["127 cm", 50],
  ])("reads %s", (words, inches) => expect(lengthsIn(words)).toEqual([inches]));

  it("keeps both meanings of a number without a unit", () => expect(lengthsIn("6 by 3")).toEqual([6, 72, 3, 36]));
});

describe("sizes in the address", () => {
  it("survive the way there and back", () => {
    const counter = { ...standardCounter("u"), depth: 24.75, backsplash: true };
    expect(counterFromQuery(Object.fromEntries(new URLSearchParams(counterToQuery(counter))))).toEqual(counter);
  });

  it("fall back to a usual kitchen when someone edits them badly", () => {
    expect(counterFromQuery({ shape: "l", runs: "9999x-3" })).toEqual(standardCounter("l"));
    expect(counterFromQuery({ shape: "spiral" })).toEqual(standardCounter("l"));
  });
});
