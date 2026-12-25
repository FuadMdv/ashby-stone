import { describe, expect, it } from "vitest";
import { extendedEnd, holdEnd, isActive } from "@/lib/holds";
import type { Hold } from "@/lib/types";

const hold: Hold = { id: "H1", lot: "A-1", customer: "Test", email: "t@test.example", placedOn: "2026-11-10", lastDay: "2026-11-13", releasedOn: null };

describe("holds", () => {
  it("last three days", () => expect(holdEnd("2026-11-10")).toBe("2026-11-13"));
  it("run to Monday when they would end on a Sunday", () => expect(holdEnd("2026-11-19")).toBe("2026-11-23"));

  it("are active through the last day and free the next morning", () => {
    expect(isActive(hold, "2026-11-13")).toBe(true);
    expect(isActive(hold, "2026-11-14")).toBe(false);
    expect(isActive({ ...hold, releasedOn: "2026-11-12" }, "2026-11-12")).toBe(false);
  });

  it("can be extended up to ten days in all", () => {
    expect(extendedEnd(hold)).toBe("2026-11-16");
    expect(extendedEnd({ ...hold, lastDay: "2026-11-16" })).toBe("2026-11-19");
    expect(extendedEnd({ ...hold, lastDay: "2026-11-19" })).toBeNull();
  });
});
