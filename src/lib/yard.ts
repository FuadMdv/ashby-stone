import { daysBetween, today } from "./clock";
import { photo } from "./data/stones";
import { store } from "./data/store";
import { extendedEnd, isActive, OLD_REMNANT_DAYS } from "./holds";
import { sqft } from "./inches";
import { can, type Role } from "./roles";
import { slabStatus, type SlabStatus } from "./status";
import type { Hold, Job, Message, Quote, Slab, Stone } from "./types";

/** What each screen receives. A role that may not see cost gets objects without the field, not a hidden column. */

export type YardData = { stones: Stone[]; slabs: Slab[]; holds: Hold[]; quotes: Quote[]; jobs: Job[]; messages: Message[] };

export async function loadYard(): Promise<YardData> {
  const [stones, slabs, holds, quotes, jobs, messages] = await Promise.all([store.stones(), store.slabs(), store.holds(), store.quotes(), store.jobs(), store.messages()]);
  return { stones, slabs, holds, quotes, jobs, messages };
}

export const stoneOf = (yard: YardData, slab: Slab) => yard.stones.find((stone) => stone.id === slab.stoneId)!;
export const findSlab = (yard: YardData, lot: string) => yard.slabs.find((slab) => slab.lot === lot);
export const statusOf = (yard: YardData, slab: Slab) => slabStatus(slab, yard.holds, yard.jobs, today());
export const onRacks = (yard: YardData) => yard.slabs.filter((slab) => !slab.cutOn);
/** Slabs a new customer can still have. */
export const freeSlabs = (yard: YardData) => onRacks(yard).filter((slab) => statusOf(yard, slab).state === "free");

/** Stone as anyone may see it: no cost. */
export type PublicStone = Omit<Stone, "costSqftCents" | "photoId"> & { photo: string; largePhoto: string };

export function publicStone(stone: Stone): PublicStone {
  const { id, name, kind, color, finish, thicknessCm, veined, remnantTier, priceSqftCents, photographer } = stone;
  return { id, name, kind, color, finish, thicknessCm, veined, remnantTier, priceSqftCents, photographer, photo: photo(stone.photoId), largePhoto: photo(stone.photoId, 1800) };
}

export type SlabRow = {
  lot: string;
  stone: PublicStone;
  widthIn: number;
  heightIn: number;
  rack: string;
  arrivedOn: string;
  daysHere: number;
  isRemnant: boolean;
  parentLot: string | null;
  isOld: boolean;
  status: SlabStatus;
  hold: { id: string; customer: string; lastDay: string } | null;
  job: { id: string; customer: string; title: string } | null;
  /** What the shop paid for the stone in this piece. Only for roles that may see cost. */
  costCents?: number;
};

export function slabRows(yard: YardData, role: Role): SlabRow[] {
  return yard.slabs.map((slab) => {
    const stone = stoneOf(yard, slab);
    const daysHere = daysBetween(slab.arrivedOn, today());
    const hold = yard.holds.find((h) => h.lot === slab.lot && isActive(h, today()));
    const job = yard.jobs.find((j) => j.lots.includes(slab.lot));
    return {
      lot: slab.lot,
      stone: publicStone(stone),
      widthIn: slab.widthIn,
      heightIn: slab.heightIn,
      rack: slab.rack,
      arrivedOn: slab.arrivedOn,
      daysHere,
      isRemnant: slab.isRemnant,
      parentLot: slab.parentLot,
      isOld: slab.isRemnant && !slab.cutOn && daysHere > OLD_REMNANT_DAYS,
      status: statusOf(yard, slab),
      hold: hold ? { id: hold.id, customer: hold.customer, lastDay: hold.lastDay } : null,
      job: job ? { id: job.id, customer: job.customer, title: job.title } : null,
      ...(can(role, "see-cost") && { costCents: Math.round(sqft(slab.widthIn * slab.heightIn) * stone.costSqftCents) }),
    };
  });
}

export type HoldRow = {
  id: string;
  lot: string;
  stoneName: string;
  stonePhoto: string;
  widthIn: number;
  heightIn: number;
  customer: string;
  placedOn: string;
  lastDay: string;
  /** The day an extension would run to, or null when no more is allowed. */
  extendTo: string | null;
  email?: string;
};

export function holdRows(yard: YardData, role: Role): HoldRow[] {
  return yard.holds
    .filter((hold) => isActive(hold, today()))
    .sort((a, b) => a.lastDay.localeCompare(b.lastDay) || a.placedOn.localeCompare(b.placedOn))
    .map((hold) => {
      const slab = findSlab(yard, hold.lot)!;
      const stone = stoneOf(yard, slab);
      return {
        id: hold.id, lot: hold.lot, stoneName: stone.name, stonePhoto: photo(stone.photoId), widthIn: slab.widthIn, heightIn: slab.heightIn,
        customer: hold.customer, placedOn: hold.placedOn, lastDay: hold.lastDay, extendTo: extendedEnd(hold),
        ...(can(role, "manage-holds") && { email: hold.email }),
      };
    });
}

/** The small numbers in the menu: things waiting for someone. */
export function menuCounts(yard: YardData) {
  return {
    holds: yard.holds.filter((hold) => isActive(hold, today())).length,
    cuts: yard.jobs.filter((job) => !job.doneOn).length,
    quotes: yard.quotes.filter((quote) => quote.status === "New").length,
    messages: yard.messages.filter((message) => message.status === "Waiting").length,
  };
}
