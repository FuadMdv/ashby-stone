import { addDays, isSunday, shortDay, today } from "./clock";
import { store } from "./data/store";
import { jobPlan } from "./job-plan";
import { extendedEnd, holdEnd, isActive } from "./holds";
import { toQuarter } from "./inches";
import { jobTitle, layoutPieces } from "./layout";
import { offerOnLot } from "./match";
import type { CutRequest, QuoteRequest, SlabRequest } from "./requests";
import type { Hold, Job, Quote, Slab } from "./types";
import { findSlab, loadYard, statusOf, stoneOf, type YardData } from "./yard";

/** Every change to the yard. The rules are checked here again, whatever the screen has shown. */

export class ActionError extends Error {
  constructor(readonly status: 404 | 409 | 422, message: string) {
    super(message);
  }
}

const DAYS_TO_CUT = 7;
const ANSWERED = "This message already has an answer.";

function slabToSell(yard: YardData, lot: string): Slab {
  const slab = findSlab(yard, lot);
  if (!slab) throw new ActionError(404, "This lot is not in the yard.");
  if (statusOf(yard, slab).state !== "free") throw new ActionError(409, "Someone else has this slab now. Please pick another one.");
  return slab;
}

export async function placeHold(request: Pick<Hold, "lot" | "customer" | "email">): Promise<Hold> {
  slabToSell(await loadYard(), request.lot);
  const hold = await store.addHold({ ...request, placedOn: today(), lastDay: holdEnd(today()), releasedOn: null }, today());
  if (!hold) throw new ActionError(409, "Someone else has this slab now. Please pick another one.");
  return hold;
}

export async function changeHold(id: string, action: "extend" | "release"): Promise<void> {
  const hold = (await store.holds()).find((h) => h.id === id && isActive(h, today()));
  if (!hold) throw new ActionError(404, "This hold has already ended.");
  if (action === "release") return store.updateHold(id, { releasedOn: today() });
  const lastDay = extendedEnd(hold);
  if (!lastDay) throw new ActionError(409, "This hold has run for as long as we allow.");
  return store.updateHold(id, { lastDay });
}

export async function requestQuote({ lot, counters, customer, email, street, measureOn, messageId }: QuoteRequest): Promise<Quote> {
  const yard = await loadYard();
  const slab = findSlab(yard, lot);
  if (!slab) throw new ActionError(404, "This lot is not in the yard.");
  // The customer who holds the slab may of course ask for a quote on it.
  const ownHold = yard.holds.some((h) => h.lot === lot && isActive(h, today()) && h.email === email);
  if (!ownHold) slabToSell(yard, lot);
  if (measureOn && (measureOn <= today() || isSunday(measureOn))) throw new ActionError(422, "Pick a day after today, Monday to Saturday.");

  const pieces = layoutPieces(counters);
  const { plan, price, reason } = offerOnLot(yard, lot, pieces) ?? { plan: null, price: null, reason: "This slab is already cut." };
  if (!plan || !price) throw new ActionError(422, reason ?? "These pieces do not fit.");
  const quote = await store.addQuote({
    customer, email, street, measureOn, pieces, lots: plan.sheets.map((s) => s.lot), price, status: "New", createdOn: today(),
  }, messageId);
  if (!quote) throw new ActionError(409, ANSWERED);
  return quote;
}

/** The message does not ask for a quote. */
export async function closeMessage(id: string): Promise<void> {
  if (!(await store.closeMessage(id))) throw new ActionError(409, ANSWERED);
}

export async function decideQuote(number: string, action: "accept" | "close"): Promise<Job | null> {
  const yard = await loadYard();
  const quote = yard.quotes.find((q) => q.number === number);
  if (!quote) throw new ActionError(404, "There is no such quote.");
  if (quote.status !== "New") throw new ActionError(409, "This quote is already decided.");
  if (action === "close") {
    await store.setQuoteStatus(number, "Closed");
    return null;
  }

  const holds = yard.holds.filter((h) => quote.lots.includes(h.lot) && isActive(h, today()));
  const other = holds.find((h) => h.email !== quote.email);
  if (other) throw new ActionError(409, `Lot ${other.lot} is held for ${other.customer} until ${shortDay(other.lastDay)}.`);
  for (const lot of quote.lots) if (!holds.some((h) => h.lot === lot)) slabToSell(yard, lot);

  // The customer's own hold has done its work.
  for (const hold of holds) await store.updateHold(hold.id, { releasedOn: today() });
  const inAWeek = addDays(today(), DAYS_TO_CUT);
  const cutOn = isSunday(inAWeek) ? addDays(inAWeek, 1) : inAWeek;
  await store.setQuoteStatus(number, "Accepted");
  return store.addJob({ quoteNumber: number, customer: quote.customer, title: jobTitle(quote.pieces), cutOn, pieces: quote.pieces, lots: quote.lots, moves: null, doneOn: null });
}

export async function addSlab(request: SlabRequest): Promise<void> {
  if (!(await store.stones()).some((stone) => stone.id === request.stoneId)) throw new ActionError(422, "Pick a stone from the list.");
  const added = await store.addSlab({ ...request, arrivedOn: today(), parentLot: null, isRemnant: false, cutOn: null });
  if (!added) throw new ActionError(409, "This lot number is already used.");
}

/** Saves the measured sizes and the chosen slabs, or marks the job as cut and racks the leftovers. */
export async function updateCut(jobId: string, { action, ...change }: CutRequest): Promise<Slab[]> {
  const yard = await loadYard();
  const job = yard.jobs.find((j) => j.id === jobId);
  if (!job) throw new ActionError(404, "There is no such job.");
  if (job.doneOn) throw new ActionError(409, "This job is already cut.");

  const { lots, moves } = change;
  const slabs = lots.map((lot) => (job.lots.includes(lot) ? findSlab(yard, lot)! : slabToSell(yard, lot)));
  const stone = stoneOf(yard, findSlab(yard, job.lots[0])!);
  if (slabs.some((slab) => slab.stoneId !== stone.id)) throw new ActionError(422, `This job was sold in ${stone.name}.`);

  const { pieces, result } = jobPlan(job.pieces, slabs, stone, change);
  if (!result.fits) throw new ActionError(422, result.reason);

  if (action === "save") {
    await store.updateJob(jobId, { pieces, lots, moves });
    return [];
  }
  const remnants = result.plan.sheets.flatMap((sheet) =>
    sheet.remnants.map((rect) => ({
      stoneId: stone.id, widthIn: toQuarter(rect.width), heightIn: toQuarter(rect.height), rack: "F", arrivedOn: today(), parentLot: sheet.lot, isRemnant: true, cutOn: null,
    })),
  );
  // A slab that was booked but not needed stays on its rack.
  const usedLots = result.plan.sheets.map((sheet) => sheet.lot);
  const racked = await store.finishJob(jobId, { pieces, lots: usedLots, moves, remnants, on: today() });
  if (!racked) throw new ActionError(409, "This job is already cut.");
  return racked;
}
