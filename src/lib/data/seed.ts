import { addDays, isSunday } from "../clock";
import { layoutPieces, type Counter } from "../layout";
import { priceJob } from "../price";
import type { Hold, Job, Piece, Quote, Slab } from "../types";
import { MESSAGES } from "./messages";
import { STONES } from "./stones";

/** Sample yard of a made-up company. Every name, address and lot number is invented. */

type SlabRow = [lot: string, widthIn: number, heightIn: number];
const bundle = (stoneId: string, rack: string, arrivedOn: string, rows: SlabRow[]): Slab[] =>
  rows.map(([lot, widthIn, heightIn]) => ({ lot, stoneId, widthIn, heightIn, rack, arrivedOn, parentLot: null, isRemnant: false, cutOn: null }));

const slabs: Slab[] = [
  ...bundle("carrara", "A", "2026-09-22", [["2201", 118, 70], ["2202", 118, 70], ["2203", 116, 69]]),
  ...bundle("taj", "A", "2026-10-08", [["2231", 128, 65], ["2232", 128, 65], ["2233", 127, 65]]),
  ...bundle("bardiglio", "A", "2026-08-19", [["2168", 114, 72], ["2169", 114, 71]]),
  ...bundle("fusion", "B", "2026-10-27", [["2246", 122, 74], ["2247", 122, 73]]),
  ...bundle("river", "B", "2026-09-03", [["2184", 112, 62], ["2185", 110, 62], ["2186", 104, 60]]),
  ...bundle("alpine", "B", "2026-07-30", [["2151", 108, 66], ["2152", 108, 66], ["2153", 106, 64]]),
  ...bundle("wave", "C", "2026-10-15", [["2237", 125, 68], ["2238", 125, 68], ["2239", 124, 67]]),
  ...bundle("luna", "C", "2026-11-05", [["2251", 126, 63], ["2252", 126, 63], ["2253", 126, 63], ["2254", 125, 63], ["2255", 125, 62]]),
  ...bundle("sahara", "D", "2026-09-16", [["2193", 120, 66], ["2194", 120, 66], ["2195", 119, 66], ["2196", 118, 65]]),
  ...bundle("galaxy", "D", "2026-10-20", [["2241", 123, 70], ["2242", 123, 70], ["2243", 122, 69], ["2244", 121, 69]]),
  ...bundle("snowfield", "E", "2026-11-10", [["2261", 126, 63], ["2262", 126, 63], ["2263", 126, 63], ["2264", 126, 63], ["2265", 126, 63]]),
  ...bundle("harbor", "E", "2026-10-29", [["2248", 126, 63], ["2249", 126, 63], ["2250", 126, 63]]),
  // Already cut: these lots are in the books, not on a rack.
  { ...bundle("harbor", "E", "2026-10-29", [["2256", 126, 63]])[0], cutOn: "2026-11-16" },
];

type RemnantRow = [lot: string, stoneId: string, widthIn: number, heightIn: number, cutOn: string];
const remnants: Slab[] = (
  [
    ["R-104", "alpine", 66, 30, "2026-05-12"],
    ["R-107", "wave", 58, 34, "2026-06-03"],
    ["R-109", "taj", 72, 27, "2026-06-24"],
    ["R-112", "luna", 88, 28, "2026-07-08"],
    ["R-114", "carrara", 63, 32, "2026-07-21"],
    ["R-117", "fusion", 54, 36, "2026-08-04"],
    ["R-118", "galaxy", 76, 40, "2026-08-11"],
    ["R-121", "sahara", 52, 27, "2026-09-02"],
    ["R-124", "river", 68, 33, "2026-09-25"],
    ["R-126", "snowfield", 97, 32.5, "2026-10-09"],
    ["R-129", "bardiglio", 61, 29, "2026-10-30"],
    ["R-131", "harbor", 124, 35.25, "2026-11-16"],
  ] satisfies RemnantRow[]
).map(([lot, stoneId, widthIn, heightIn, cutOn]) => ({
  lot, stoneId, widthIn, heightIn, rack: "F", arrivedOn: cutOn, parentLot: lot === "R-131" ? "2256" : null, isRemnant: true, cutOn: null,
}));

const hold = (id: string, lot: string, customer: string, placedOn: string, lastDay: string): Hold => ({
  id, lot, customer, email: `${customer.split(" ").at(-1)!.toLowerCase()}@mail.example`, placedOn, lastDay, releasedOn: null,
});

const holds: Hold[] = [
  hold("H-301", "2246", "Joan Tilley", "2026-11-14", "2026-11-17"),
  hold("H-302", "R-118", "Leon Pryor", "2026-11-14", "2026-11-17"),
  hold("H-298", "2193", "Ines Calloway", "2026-11-10", "2026-11-17"),
  hold("H-303", "2201", "Tom Aldridge", "2026-11-16", "2026-11-19"),
  hold("H-304", "2241", "Renata Voss", "2026-11-16", "2026-11-19"),
  hold("H-299", "2151", "Joel Prentice", "2026-11-13", "2026-11-19"),
  hold("H-305", "2261", "Grace Tillman", "2026-11-17", "2026-11-20"),
  hold("H-306", "R-124", "Owen Marsh", "2026-11-17", "2026-11-20"),
];

const counter = (change: Partial<Counter> & Pick<Counter, "shape" | "runs">): Counter => ({ depth: 25.5, backsplash: false, sinks: 0, cooktops: 0, ...change });

const work = {
  moreno: layoutPieces([counter({ shape: "l", runs: [118, 90], backsplash: true, sinks: 1, cooktops: 1 })]),
  okafor: layoutPieces([counter({ shape: "vanity", runs: [61], depth: 22.5, sinks: 1 })]),
  hollis: layoutPieces([
    counter({ shape: "u", runs: [98, 122, 98], sinks: 1, cooktops: 1 }),
  ]),
  brandt: layoutPieces([counter({ shape: "island", runs: [86], depth: 34, cooktops: 1 })]),
  keller: layoutPieces([counter({ shape: "straight", runs: [118], sinks: 1 })]),
  sorensen: layoutPieces([counter({ shape: "straight", runs: [94], sinks: 1, backsplash: true })]),
  patel: layoutPieces([counter({ shape: "galley", runs: [108, 90], sinks: 1, cooktops: 1 })]),
  lindgren: layoutPieces([counter({ shape: "vanity", runs: [48], depth: 22.5, sinks: 1 })]),
  ramsey: layoutPieces([counter({ shape: "l", runs: [112, 80], sinks: 1 })]),
};

const allSlabs = [...slabs, ...remnants];

function quote(number: string, customer: string, street: string, createdOn: string, measureOn: string | null, pieces: Piece[], lots: string[], status: Quote["status"]): Quote {
  const slab = allSlabs.find((s) => s.lot === lots[0])!;
  const price = priceJob(pieces, STONES.find((s) => s.id === slab.stoneId)!, slab.isRemnant)!;
  const email = `${customer.split(" ").at(-1)!.toLowerCase()}@mail.example`;
  return { number, customer, email, street, measureOn, pieces, lots, price, status, createdOn };
}

/** Usual jobs of the shop, for the quotes of the weeks before. */
const usual = {
  largeKitchen: layoutPieces([counter({ shape: "u", runs: [96, 124, 96], backsplash: true, sinks: 1, cooktops: 1 })]),
  kitchen: layoutPieces([counter({ shape: "l", runs: [116, 84], backsplash: true, sinks: 1, cooktops: 1 })]),
  galley: layoutPieces([counter({ shape: "galley", runs: [106, 92], sinks: 1, cooktops: 1 })]),
  straight: layoutPieces([counter({ shape: "straight", runs: [104], backsplash: true, sinks: 1 })]),
  island: layoutPieces([counter({ shape: "island", runs: [84], depth: 38 })]),
  vanity: layoutPieces([counter({ shape: "vanity", runs: [60], depth: 22.5, sinks: 1 })]),
};

type PastQuote = [number: string, customer: string, street: string, createdOn: string, job: keyof typeof usual, stoneId: string, status: "Accepted" | "Closed"];
const pastRows: PastQuote[] = [
  ["Q-1035", "Dana Whitcomb", "Harbor Lane, Harborview", "2026-10-30", "island", "fusion", "Accepted"],
  ["Q-1034", "Felix Arden", "Station Road, Old Town", "2026-10-28", "largeKitchen", "galaxy", "Closed"],
  ["Q-1033", "Nora Castell", "Meadow Street, Westfield", "2026-10-26", "largeKitchen", "snowfield", "Accepted"],
  ["Q-1032", "Hugo Bellamy", "Elm Street, Northside", "2026-10-24", "kitchen", "taj", "Accepted"],
  ["Q-1031", "Ivy Renshaw", "Mill Lane, Old Town", "2026-10-22", "vanity", "carrara", "Closed"],
  ["Q-1030", "Samir Haddon", "Quarry Road, Eastgate", "2026-10-21", "largeKitchen", "harbor", "Accepted"],
  ["Q-1029", "Clara Winslow", "Bridge Street, Riverside", "2026-10-19", "straight", "sahara", "Closed"],
  ["Q-1028", "Peter Langley", "Cooper Street, Riverside", "2026-10-16", "galley", "wave", "Accepted"],
  ["Q-1027", "Maya Ellery", "Garden Street, Eastgate", "2026-10-15", "straight", "sahara", "Closed"],
  ["Q-1026", "Oscar Finch", "Alder Street, Northside", "2026-10-13", "island", "river", "Accepted"],
  ["Q-1025", "Ruth Amberly", "Linden Street, Northside", "2026-10-12", "vanity", "bardiglio", "Closed"],
  ["Q-1024", "Theo Barlow", "Orchard Avenue, Westfield", "2026-10-09", "largeKitchen", "galaxy", "Accepted"],
  ["Q-1023", "Lena Foxworth", "Bay Street, Harborview", "2026-10-08", "straight", "snowfield", "Accepted"],
  ["Q-1022", "Marcus Dell", "Station Road, Old Town", "2026-10-06", "kitchen", "taj", "Accepted"],
  ["Q-1021", "Helen Strand", "Elm Street, Northside", "2026-10-05", "island", "sahara", "Closed"],
  ["Q-1020", "Victor Lyle", "Meadow Street, Westfield", "2026-10-02", "galley", "sahara", "Accepted"],
  ["Q-1019", "Amy Thornbury", "Bridge Street, Riverside", "2026-09-30", "island", "carrara", "Accepted"],
  ["Q-1018", "Karl Jessop", "Harbor Lane, Harborview", "2026-09-29", "vanity", "alpine", "Closed"],
  ["Q-1017", "Tessa Godwin", "Quarry Road, Eastgate", "2026-09-28", "largeKitchen", "luna", "Accepted"],
  ["Q-1016", "Louis Hartnell", "Alder Street, Northside", "2026-09-25", "kitchen", "wave", "Accepted"],
  ["Q-1015", "Greer Maddox", "Bay Street, Harborview", "2026-09-23", "island", "taj", "Accepted"],
  ["Q-1014", "Philip Ostrow", "Mill Lane, Old Town", "2026-09-21", "largeKitchen", "luna", "Closed"],
  ["Q-1013", "Sylvia Rowan", "Linden Street, Northside", "2026-09-18", "galley", "snowfield", "Accepted"],
  ["Q-1012", "Dennis Cole", "Garden Street, Eastgate", "2026-09-17", "vanity", "carrara", "Accepted"],
  ["Q-1011", "Judith Penrose", "Cooper Street, Riverside", "2026-09-16", "straight", "harbor", "Closed"],
  ["Q-1010", "Aaron Whitley", "Orchard Avenue, Westfield", "2026-09-14", "kitchen", "galaxy", "Accepted"],
  ["Q-1009", "Fiona Garrick", "Station Road, Old Town", "2026-09-11", "largeKitchen", "wave", "Accepted"],
  ["Q-1008", "Ralph Sutter", "Elm Street, Northside", "2026-09-10", "island", "river", "Closed"],
  ["Q-1007", "Carmen Ibsen", "Meadow Street, Westfield", "2026-09-08", "kitchen", "harbor", "Accepted"],
  ["Q-1006", "Ned Hollander", "Harbor Lane, Harborview", "2026-09-04", "galley", "sahara", "Closed"],
  ["Q-1005", "Beth Corliss", "Bridge Street, Riverside", "2026-09-02", "kitchen", "snowfield", "Accepted"],
  ["Q-1004", "Ian Trask", "Quarry Road, Eastgate", "2026-08-31", "vanity", "bardiglio", "Accepted"],
  ["Q-1003", "Paula Renwick", "Bay Street, Harborview", "2026-08-28", "largeKitchen", "galaxy", "Accepted"],
  ["Q-1002", "Gordon Lisle", "Mill Lane, Old Town", "2026-08-27", "straight", "wave", "Accepted"],
  ["Q-1001", "Nadia Kessler", "Alder Street, Northside", "2026-08-26", "kitchen", "carrara", "Closed"],
  ["Q-1000", "Stuart Venn", "Linden Street, Northside", "2026-08-24", "vanity", "taj", "Accepted"],
  ["Q-999", "Miriam Lockhart", "Garden Street, Eastgate", "2026-08-21", "kitchen", "luna", "Accepted"],
  ["Q-998", "Todd Emery", "Cooper Street, Riverside", "2026-08-19", "island", "alpine", "Closed"],
  ["Q-997", "Wanda Pickett", "Orchard Avenue, Westfield", "2026-08-17", "galley", "galaxy", "Accepted"],
  ["Q-996", "Joan Farraday", "Station Road, Old Town", "2026-08-14", "kitchen", "taj", "Closed"],
  ["Q-995", "Curtis Noble", "Elm Street, Northside", "2026-08-12", "largeKitchen", "harbor", "Accepted"],
  ["Q-994", "Leah Sandoval", "Meadow Street, Westfield", "2026-08-10", "straight", "sahara", "Accepted"],
  ["Q-993", "Howard Quill", "Harbor Lane, Harborview", "2026-08-07", "galley", "wave", "Accepted"],
  ["Q-992", "Esther Vaughn", "Bridge Street, Riverside", "2026-08-05", "kitchen", "sahara", "Closed"],
  ["Q-991", "Dale Winters", "Quarry Road, Eastgate", "2026-08-03", "vanity", "river", "Accepted"],
];

/** Slabs of past quotes are cut by now, for this customer or for another one. A large kitchen takes two. */
const pastSlabs = pastRows.map(([, , , createdOn, job, stoneId], i): Slab[] => {
  const sample = slabs.find((slab) => slab.stoneId === stoneId)!;
  const cutOn = addDays(createdOn, isSunday(addDays(createdOn, 10)) ? 11 : 10);
  const lots = job === "largeKitchen" ? [2140 - 2 * i, 2141 - 2 * i] : [2140 - 2 * i];
  return lots.map((lot) => ({ ...sample, lot: String(lot), arrivedOn: addDays(createdOn, -24), cutOn }));
});
allSlabs.push(...pastSlabs.flat());

const pastQuotes = pastRows.map(([number, customer, street, createdOn, job, , status], i) =>
  quote(number, customer, street, createdOn, status === "Accepted" ? addDays(createdOn, isSunday(addDays(createdOn, 5)) ? 6 : 5) : null, usual[job], pastSlabs[i].map((slab) => slab.lot), status),
);

const quotes: Quote[] = [
  quote("Q-1048", "Karin Sorensen", "Alder Street, Northside", "2026-11-17", "2026-11-20", work.sorensen, ["2152"], "New"),
  quote("Q-1047", "Anil Patel", "Quarry Road, Eastgate", "2026-11-16", "2026-11-23", work.patel, ["2242"], "New"),
  quote("Q-1046", "Britt Lindgren", "Mill Lane, Old Town", "2026-11-16", null, work.lindgren, ["R-114"], "New"),
  quote("Q-1045", "Wade Ramsey", "Cooper Street, Riverside", "2026-11-16", "2026-11-19", work.ramsey, ["2194"], "Accepted"),
  quote("Q-1044", "June Atwater", "Bay Street, Harborview", "2026-11-14", "2026-11-19", usual.kitchen, ["2237"], "New"),
  quote("Q-1043", "Paul Hollis", "Orchard Avenue, Westfield", "2026-11-10", "2026-11-13", work.hollis, ["2251", "2252"], "Accepted"),
  quote("Q-1042", "Greta Brandt", "Cooper Street, Riverside", "2026-11-09", "2026-11-12", work.brandt, ["2184"], "Accepted"),
  quote("Q-1041", "Colin Mercer", "Garden Street, Eastgate", "2026-11-09", null, usual.straight, ["2169"], "Closed"),
  quote("Q-1040", "Chidi Okafor", "Linden Street, Northside", "2026-11-06", "2026-11-11", work.okafor, ["R-109"], "Accepted"),
  quote("Q-1039", "Lucia Moreno", "Bay Street, Harborview", "2026-11-05", "2026-11-10", work.moreno, ["2231"], "Accepted"),
  quote("Q-1038", "Edith Farrow", "Linden Street, Northside", "2026-11-04", null, usual.kitchen, ["2262"], "Closed"),
  quote("Q-1037", "Bruno Salter", "Mill Lane, Old Town", "2026-11-02", null, usual.island, ["2242"], "Closed"),
  quote("Q-1036", "Simon Keller", "Garden Street, Eastgate", "2026-10-31", "2026-11-09", work.keller, ["2256"], "Accepted"),
  ...pastQuotes,
];

const jobs: Job[] = [
  { id: "J-512", quoteNumber: "Q-1039", customer: "Lucia Moreno", title: "Kitchen", cutOn: "2026-11-18", pieces: work.moreno, lots: ["2231"], moves: null, doneOn: null },
  { id: "J-513", quoteNumber: "Q-1040", customer: "Chidi Okafor", title: "Bathroom vanity", cutOn: "2026-11-19", pieces: work.okafor, lots: ["R-109"], moves: null, doneOn: null },
  { id: "J-514", quoteNumber: "Q-1043", customer: "Paul Hollis", title: "Kitchen", cutOn: "2026-11-20", pieces: work.hollis, lots: ["2251", "2252"], moves: null, doneOn: null },
  { id: "J-515", quoteNumber: "Q-1042", customer: "Greta Brandt", title: "Island", cutOn: "2026-11-20", pieces: work.brandt, lots: ["2184"], moves: null, doneOn: null },
  { id: "J-516", quoteNumber: "Q-1045", customer: "Wade Ramsey", title: "Kitchen", cutOn: "2026-11-23", pieces: work.ramsey, lots: ["2194"], moves: null, doneOn: null },
  { id: "J-510", quoteNumber: "Q-1036", customer: "Simon Keller", title: "Counter", cutOn: "2026-11-16", pieces: work.keller, lots: ["2256"], moves: null, doneOn: "2026-11-16" },
];

/** A fresh copy each time, so one test or visitor cannot change the next one's yard. */
export const seed = () => structuredClone({ stones: STONES, slabs: allSlabs, holds, quotes, jobs, messages: MESSAGES });
