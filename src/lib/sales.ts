import { photo } from "./data/stones";
import { addDays, daysBetween, monthDay, shortDay, today } from "./clock";
import type { DraftCounter } from "./ai/reading";
import { withUsualSizes } from "./draft-counter";
import { jobTitle, layoutPieces } from "./layout";
import { matchStones } from "./match";
import { draftOf, waitingMessages } from "./messages";
import type { Message, Quote, QuoteStatus, Stone } from "./types";
import { findSlab, freeSlabs, onRacks, stoneOf, type YardData } from "./yard";
import { isActive } from "./holds";

/** What the home screen shows: money by week, who waits for an answer, and the message Claude has read. */

export type QuoteRow = { number: string; customer: string; job: string; stone: string; stonePhoto: string; lots: string[]; status: QuoteStatus; cents: number; writtenOn: string; measureOn: string | null; waitedDays: number };
export type Money = { quotedCents: number; wonCents: number; waitingCents: number };
export type Week = Money & { monday: string; label: string; quotes: QuoteRow[] };

const WEEKS_SHOWN = 8;

export function mondayOf(day: string): string {
  const weekday = new Date(`${day}T12:00:00Z`).getUTCDay();
  return addDays(day, -((weekday + 6) % 7));
}

const total = (quotes: Quote[]) => quotes.reduce((sum, quote) => sum + quote.price.totalCents, 0);
const byStatus = (quotes: Quote[], status: QuoteStatus) => quotes.filter((quote) => quote.status === status);

const moneyOf = (quotes: Quote[]): Money => ({
  quotedCents: total(quotes),
  wonCents: total(byStatus(quotes, "Accepted")),
  waitingCents: total(byStatus(quotes, "New")),
});

/** Largest first. */
const toRows = (yard: YardData, quotes: Quote[]) => rowsOf(yard, quotes).sort((a, b) => b.cents - a.cents);

/** Every quote for the list: first the ones that wait, the longest wait on top, then the rest from new to old. */
export function quoteRows(yard: YardData): QuoteRow[] {
  const rows = rowsOf(yard, yard.quotes);
  const waiting = rows.filter((row) => row.status === "New").sort((a, b) => b.waitedDays - a.waitedDays);
  return [...waiting, ...rows.filter((row) => row.status !== "New")];
}

function rowsOf(yard: YardData, quotes: Quote[]): QuoteRow[] {
  return quotes.map((quote) => {
    const stone = stoneOf(yard, findSlab(yard, quote.lots[0])!);
    return {
      number: quote.number,
      customer: quote.customer,
      job: jobTitle(quote.pieces),
      stone: stone.name,
      stonePhoto: photo(stone.photoId),
      lots: quote.lots,
      status: quote.status,
      cents: quote.price.totalCents,
      writtenOn: monthDay(quote.createdOn),
      measureOn: quote.measureOn && monthDay(quote.measureOn),
      waitedDays: daysBetween(quote.createdOn, today()),
    };
  });
}

/** A quote counts in the week it was written, and stays there when it is won. So won money is always a part of quoted money. */
export function salesByWeek(yard: YardData): { weeks: Week[]; all: Money; waiting: QuoteRow[] } {
  const firstMonday = addDays(mondayOf(today()), -7 * (WEEKS_SHOWN - 1));
  const shown = yard.quotes.filter((quote) => quote.createdOn >= firstMonday);
  const weeks = Array.from({ length: WEEKS_SHOWN }, (_, i) => {
    const monday = addDays(firstMonday, 7 * i);
    const quotes = shown.filter((quote) => mondayOf(quote.createdOn) === monday);
    return { monday, label: monday === mondayOf(today()) ? "This week" : monthDay(monday), ...moneyOf(quotes), quotes: toRows(yard, quotes) };
  });
  return { weeks, all: moneyOf(shown), waiting: toRows(yard, byStatus(yard.quotes, "New")) };
}

export type DayFigures = { wonCents: number; wonJobs: number; holds: number; endToday: number; cuts: number; nextCut: string | null; freeSlabs: number; pieces: number };

/** The four figures of the home screen. */
export function dayFigures(yard: YardData, weeks: Week[]): DayFigures {
  const holds = yard.holds.filter((hold) => isActive(hold, today()));
  const cuts = yard.jobs.filter((job) => !job.doneOn).map((job) => job.cutOn).sort();
  const won = weeks.flatMap((week) => week.quotes).filter((quote) => quote.status === "Accepted");
  return {
    wonCents: won.reduce((sum, quote) => sum + quote.cents, 0),
    wonJobs: won.length,
    holds: holds.length,
    endToday: holds.filter((hold) => hold.lastDay === today()).length,
    cuts: cuts.length,
    nextCut: cuts.length ? shortDay(cuts[0]) : null,
    freeSlabs: freeSlabs(yard).length,
    pieces: onRacks(yard).length,
  };
}

export type ReadMessage = {
  id: string;
  sender: Message["sender"];
  /** The sentence of the message that leaves a size open. */
  openLine: string;
  counters: DraftCounter[];
  stone: Pick<Stone, "name" | "photoId" | "priceSqftCents" | "remnantTier">;
  isRemnant: boolean;
  /** Price from the shop's list, with usual sizes in the gaps. */
  cents: number;
};

/** The waiting message worth the most, checked and priced by our own code. Null when none of them can be priced yet. */
export function largestMessage(yard: YardData): ReadMessage | null {
  const read = waitingMessages(yard.messages).flatMap((message) => priceMessage(yard, message) ?? []);
  return read.sort((a, b) => b.cents - a.cents)[0] ?? null;
}

function priceMessage(yard: YardData, message: Message): ReadMessage | null {
  const draft = draftOf(message, yard.stones);
  const stone = yard.stones.find((s) => s.id === draft?.stoneId);
  if (!draft?.counters.length || !stone) return null;
  const { counters } = draft;
  const [offer] = matchStones({ ...yard, stones: [stone] }, layoutPieces(counters.map(withUsualSizes))).matches;
  if (!offer) return null;

  const open = Math.max(0, counters.findIndex((counter) => counter.depth === null || counter.runs.includes(null)));
  const words = message.reading?.counters[open].runs[0]?.words ?? "";
  const openLine = message.text.split(/(?<=\.)\s+/).find((sentence) => sentence.includes(words)) ?? "";

  return {
    id: message.id,
    sender: message.sender,
    openLine,
    counters,
    stone: { name: stone.name, photoId: stone.photoId, priceSqftCents: stone.priceSqftCents, remnantTier: stone.remnantTier },
    isRemnant: offer.best.isRemnant,
    cents: offer.best.totalCents,
  };
}
