import { describe, expect, it } from "vitest";
import { lengthsIn } from "@/lib/ai/numbers";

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
