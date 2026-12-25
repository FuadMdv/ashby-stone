import { MAX_SEAMS, planCut, type CutPlan, type FitResult, type Sheet, type SheetPlan } from "./fit";
import { priceJob } from "./price";
import type { Piece, Price, Slab, Stone } from "./types";
import { findSlab, freeSlabs, publicStone, statusOf, stoneOf, type PublicStone, type YardData } from "./yard";

const areaOf = (slab: Slab) => slab.widthIn * slab.heightIn;
export const asSheet = ({ lot, widthIn, heightIn }: Slab): Sheet => ({ lot, widthIn, heightIn });

/**
 * One slab without extra seams is best, then one slab with a seam, then two slabs.
 * Remnants are sold as single pieces and never with a hidden extra seam.
 */
export function planOn(slab: Slab, sisters: Slab[], stone: Stone, pieces: Piece[]): FitResult {
  const { veined } = stone;
  const one = [asSheet(slab)];
  const alone = planCut(pieces, one, { veined, extraSeams: 0 });
  if (alone.fits || slab.isRemnant) return alone;

  const joined = planCut(pieces, one, { veined, extraSeams: MAX_SEAMS });
  if (joined.fits) return joined;

  for (const sister of sisters) {
    for (const extraSeams of [0, MAX_SEAMS]) {
      const both = planCut(pieces, [...one, asSheet(sister)], { veined, extraSeams });
      if (both.fits) return both;
    }
  }
  return alone;
}

export type Offer = { lots: string[]; isRemnant: boolean; seams: number; totalCents: number; sheets: SheetPlan[] };
export type StoneMatch = { stone: PublicStone; best: Offer; /** Price from a full slab, when the best offer is a cheaper remnant. */ fullSlabCents: number | null };
export type MatchResult = { matches: StoneMatch[]; misses: { stoneName: string; reason: string }[] };

type Candidate = { slab: Slab; plan: CutPlan; price: Price };

function candidates(slabs: Slab[], stone: Stone, pieces: Piece[]): Candidate[] {
  return slabs.flatMap((slab) => {
    const result = planOn(slab, slabs.filter((s) => s !== slab), stone, pieces);
    const price = priceJob(pieces, stone, slab.isRemnant);
    return result.fits && price ? [{ slab, plan: result.plan, price }] : [];
  });
}

const toOffer = ({ slab, plan, price }: Candidate): Offer => ({
  lots: plan.sheets.map((sheet) => sheet.lot),
  isRemnant: slab.isRemnant,
  seams: plan.seams,
  totalCents: price.totalCents,
  sheets: plan.sheets,
});

/** The best offer in every stone the yard can still sell, cheapest first. */
export function matchStones(yard: YardData, pieces: Piece[]): MatchResult {
  const free = freeSlabs(yard).sort((a, b) => areaOf(a) - areaOf(b));
  const matches: StoneMatch[] = [];
  const misses: MatchResult["misses"] = [];

  for (const stone of yard.stones) {
    const ofStone = free.filter((slab) => slab.stoneId === stone.id);
    const whole = ofStone.filter((slab) => !slab.isRemnant);
    // Slabs of one bundle are nearly the same size, so the smallest that works is the one to offer.
    const [remnant] = candidates(ofStone.filter((slab) => slab.isRemnant), stone, pieces);
    const [full] = candidates(whole, stone, pieces).sort((a, b) => a.plan.sheets.length - b.plan.sheets.length || a.plan.seams - b.plan.seams);
    const best = remnant && (!full || remnant.price.totalCents < full.price.totalCents) ? remnant : full;

    if (best) {
      matches.push({ stone: publicStone(stone), best: toOffer(best), fullSlabCents: best === remnant && full ? full.price.totalCents : null });
    } else {
      const largest = whole.at(-1);
      const result = largest && planOn(largest, whole.filter((slab) => slab !== largest), stone, pieces);
      misses.push({ stoneName: stone.name, reason: result && !result.fits ? result.reason : "Every slab is on hold or booked today." });
    }
  }
  return { matches: matches.sort((a, b) => a.best.totalCents - b.best.totalCents), misses };
}

export type LotOffer = {
  stone: PublicStone;
  lot: string;
  widthIn: number;
  heightIn: number;
  isRemnant: boolean;
  isFree: boolean;
  /** Null when the pieces do not fit; `reason` says why. */
  plan: CutPlan | null;
  price: Price | null;
  reason: string | null;
};

/** One lot with a customer's own pieces on it. Says nothing about who holds the slab or what it cost. */
export function offerOnLot(yard: YardData, lot: string, pieces: Piece[]): LotOffer | null {
  const slab = findSlab(yard, lot);
  if (!slab || slab.cutOn) return null;
  const stone = stoneOf(yard, slab);
  const sisters = freeSlabs(yard).filter((s) => s.stoneId === stone.id && !s.isRemnant && s.lot !== lot);
  const result = planOn(slab, sisters, stone, pieces);
  const price = result.fits ? priceJob(pieces, stone, slab.isRemnant) : null;
  return {
    stone: publicStone(stone), lot, widthIn: slab.widthIn, heightIn: slab.heightIn, isRemnant: slab.isRemnant,
    isFree: statusOf(yard, slab).state === "free",
    plan: result.fits && price ? result.plan : null,
    price,
    reason: result.fits ? (price ? null : "This job is too large for a remnant price.") : result.reason,
  };
}
