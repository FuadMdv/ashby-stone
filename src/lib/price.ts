import { sqft } from "./inches";
import type { Cutout, Piece, Price, PriceLine, Stone } from "./types";

/** Shop rates in cents. Stone itself is priced per slab bundle, see `Stone.priceSqftCents`. */
export const RATES = {
  fabricationSqft: 2_400,
  installSqft: 1_100,
  edgeFoot: 1_600,
  sink: 18_500,
  cooktop: 14_500,
};

/** A remnant has one price for the whole piece, by how much stone the job takes. */
export const REMNANT_PRICES = [
  { upToSqft: 10, standard: 19_000, premium: 32_000 },
  { upToSqft: 16, standard: 29_000, premium: 48_000 },
  { upToSqft: 24, standard: 42_000, premium: 69_000 },
  { upToSqft: 36, standard: 59_000, premium: 96_000 },
];

export const dollars = (cents: number) => (cents / 100).toLocaleString("en-US", { style: "currency", currency: "USD" });
export const wholeDollars = (cents: number) => (cents / 100).toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

type PricedStone = Pick<Stone, "priceSqftCents" | "remnantTier">;

/** The list price for this much stone from a remnant, or null when it is more than the list goes to. */
export const remnantPrice = (stone: PricedStone, area: number) => REMNANT_PRICES.find((row) => area <= row.upToSqft)?.[stone.remnantTier] ?? null;

const count = (pieces: Piece[], kind: Cutout["kind"]) => pieces.flatMap((piece) => piece.cutouts).filter((cut) => cut.kind === kind).length;

/** Returns null when the job is bigger than the remnant list goes. */
function stoneLine(stone: PricedStone, area: number, fromRemnant: boolean): PriceLine | null {
  if (!fromRemnant) {
    return { label: "Stone", detail: `${area} sq ft at ${dollars(stone.priceSqftCents)}`, cents: Math.round(area * stone.priceSqftCents) };
  }
  const band = REMNANT_PRICES.find((row) => area <= row.upToSqft);
  return band ? { label: "Remnant", detail: `Fixed price up to ${band.upToSqft} sq ft`, cents: band[stone.remnantTier] } : null;
}

/** The exact price of a job. Every line is rounded to a cent first, so the lines always add up to the total. */
export function priceJob(pieces: Piece[], stone: PricedStone, fromRemnant: boolean): Price | null {
  const area = sqft(pieces.reduce((total, piece) => total + piece.widthIn * piece.depthIn, 0));
  const edgeFeet = Math.round((pieces.reduce((total, piece) => total + piece.edgeIn, 0) / 12) * 10) / 10;
  const sinks = count(pieces, "sink");
  const cooktops = count(pieces, "cooktop");

  const material = stoneLine(stone, area, fromRemnant);
  if (!material) return null;

  const lines = [
    material,
    { label: "Cutting and polishing", detail: `${area} sq ft at ${dollars(RATES.fabricationSqft)}`, cents: Math.round(area * RATES.fabricationSqft) },
    { label: "Finished edge", detail: `${edgeFeet} ft at ${dollars(RATES.edgeFoot)}`, cents: Math.round(edgeFeet * RATES.edgeFoot) },
    { label: "Sink cut-out", detail: `${sinks} at ${dollars(RATES.sink)}`, cents: sinks * RATES.sink },
    { label: "Cooktop cut-out", detail: `${cooktops} at ${dollars(RATES.cooktop)}`, cents: cooktops * RATES.cooktop },
    { label: "Delivery and installation", detail: `${area} sq ft at ${dollars(RATES.installSqft)}`, cents: Math.round(area * RATES.installSqft) },
  ].filter((line) => line.cents > 0);

  return { lines, totalCents: lines.reduce((total, line) => total + line.cents, 0) };
}
