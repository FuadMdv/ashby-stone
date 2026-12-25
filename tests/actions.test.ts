import { beforeEach, describe, expect, it, vi } from "vitest";
import type * as Actions from "@/lib/actions";
import type { Store } from "@/lib/data/store";
import type { Counter } from "@/lib/layout";

const vanity: Counter = { shape: "vanity", runs: [49], depth: 22.5, backsplash: false, sinks: 1, cooktops: 0 };
const kitchen: Counter = { shape: "u", runs: [112, 120, 112], depth: 25.5, backsplash: false, sinks: 1, cooktops: 0 };
const buyer = { customer: "Test Buyer", email: "buyer@mail.example" };
const visit = { ...buyer, street: "Elm Street, Northside", measureOn: null };

let actions: typeof Actions;
let store: Store;

// Each test starts with a yard nobody has touched.
beforeEach(async () => {
  vi.resetModules();
  delete (globalThis as { ashbyStore?: Store }).ashbyStore;
  actions = await import("@/lib/actions");
  ({ store } = await import("@/lib/data/store"));
});

describe("holds", () => {
  it("lets only one of two customers hold a slab", async () => {
    const both = await Promise.allSettled([actions.placeHold({ lot: "2263", ...buyer }), actions.placeHold({ lot: "2263", ...buyer })]);
    expect(both.map((r) => r.status).sort()).toEqual(["fulfilled", "rejected"]);
  });

  it("refuses a slab that is held, booked for the saw or already cut", async () => {
    for (const lot of ["2246", "2231", "2256"]) await expect(actions.placeHold({ lot, ...buyer })).rejects.toMatchObject({ status: 409 });
    await expect(actions.placeHold({ lot: "9999", ...buyer })).rejects.toMatchObject({ status: 404 });
  });

  it("frees the slab when it is released", async () => {
    await actions.changeHold("H-301", "release");
    await expect(actions.placeHold({ lot: "2246", ...buyer })).resolves.toMatchObject({ lastDay: "2026-11-20" });
  });

  it("stops extending after ten days", async () => {
    await expect(actions.changeHold("H-301", "extend")).resolves.toBeUndefined();
    await expect(actions.changeHold("H-298", "extend")).resolves.toBeUndefined();
    await expect(actions.changeHold("H-298", "extend")).rejects.toMatchObject({ status: 409 });
  });
});

describe("quotes", () => {
  it("prices on the server and takes a second slab for a large kitchen", async () => {
    const quote = await actions.requestQuote({ lot: "2254", counters: [kitchen], ...visit });
    expect(quote.lots).toHaveLength(2);
    expect(quote.price.totalCents).toBe(quote.price.lines.reduce((sum, line) => sum + line.cents, 0));
  });

  it("refuses a Sunday, a past day and a slab that is too small", async () => {
    await expect(actions.requestQuote({ lot: "2263", counters: [vanity], ...visit, measureOn: "2026-11-22" })).rejects.toMatchObject({ status: 422 });
    await expect(actions.requestQuote({ lot: "2263", counters: [vanity], ...visit, measureOn: "2026-11-17" })).rejects.toMatchObject({ status: 422 });
    await expect(actions.requestQuote({ lot: "R-121", counters: [{ ...vanity, runs: [51] }], ...visit })).rejects.toMatchObject({ status: 422 });
  });

  it("does not accept a quote while someone else holds the slab", async () => {
    await actions.placeHold({ lot: "2242", ...buyer });
    await expect(actions.decideQuote("Q-1047", "accept")).rejects.toMatchObject({ status: 409 });
  });

  it("turns an accepted quote into a job and books the slab", async () => {
    const job = await actions.decideQuote("Q-1047", "accept");
    expect(job).toMatchObject({ lots: ["2242"], cutOn: "2026-11-24" });
    await expect(actions.placeHold({ lot: "2242", ...buyer })).rejects.toMatchObject({ status: 409 });
    await expect(actions.decideQuote("Q-1047", "accept")).rejects.toMatchObject({ status: 409 });
  });
});

describe("cutting", () => {
  const planned = { action: "confirm" as const, lots: ["2184"], sizes: [], moves: null };

  it("takes the slab off the rack and puts the leftover on it", async () => {
    const [remnant] = await actions.updateCut("J-515", planned);
    expect(remnant).toMatchObject({ lot: "R-132", parentLot: "2184", rack: "F", arrivedOn: "2026-11-17", isRemnant: true });
    expect((await store.slabs()).find((slab) => slab.lot === "2184")?.cutOn).toBe("2026-11-17");
    await expect(actions.updateCut("J-515", planned)).rejects.toMatchObject({ status: 409 });
  });

  it("refuses another stone, someone else's slab and sizes that do not fit", async () => {
    await expect(actions.updateCut("J-515", { ...planned, lots: ["2263"] })).rejects.toMatchObject({ status: 422 });
    await expect(actions.updateCut("J-512", { ...planned, lots: ["R-109"] })).rejects.toMatchObject({ status: 409 });
    await expect(actions.updateCut("J-515", { ...planned, sizes: [{ id: "A", widthIn: 111, depthIn: 34 }] })).rejects.toMatchObject({ status: 422 });
  });

  it("keeps the measured sizes and the moves when a plan is saved", async () => {
    const moves = [{ pieceId: "A", lot: "2184", x: 10, y: 20, turned: false }];
    await actions.updateCut("J-515", { ...planned, action: "save", sizes: [{ id: "A", widthIn: 88, depthIn: 34 }], moves });
    const job = (await store.jobs()).find((j) => j.id === "J-515")!;
    expect(job).toMatchObject({ moves, doneOn: null });
    expect(job.pieces[0].widthIn).toBe(88);
  });
});
