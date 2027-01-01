import { z } from "zod";
import { STONES } from "../data/stones";
import { questionsFor } from "../draft-counter";
import { toQuarter } from "../inches";
import { LIMITS, SHAPE_INFO, SHAPES, type Shape } from "../layout";
import type { Stone } from "../types";
import { lengthsIn } from "./numbers";

/** A length together with the words it came from, so the code can check one against the other. */
const length = z.object({ inches: z.number().nullable(), words: z.string().nullable() });

/** What the model must answer. There is no field for a price, so it cannot give one. */
export const readingSchema = z.object({
  counters: z.array(
    z.object({
      shape: z.enum(SHAPES),
      runs: z.array(length),
      depth: length,
      backsplash: z.boolean(),
      sinks: z.number().int(),
      cooktops: z.number().int(),
    }),
  ),
  stoneId: z.string().nullable(),
  /** Other wishes, copied word for word. */
  notes: z.array(z.string()),
});
export type Reading = z.infer<typeof readingSchema>;

/** A counter that may still have gaps for a person to fill. */
export type DraftCounter = { shape: Shape; runs: (number | null)[]; depth: number | null; backsplash: boolean; sinks: number; cooktops: number };
export type Draft = { counters: DraftCounter[]; stoneId: string | null; notes: string[]; questions: string[] };

const MAX_COUNTERS = 4;
const plain = (text: string) => text.toLowerCase().replace(/\s+/g, " ").trim();

const MENTIONS = {
  sink: /sink|basin/i,
  cooktop: /cook\s?top|stove|hob|range|burner/i,
  backsplash: /splash/i,
};

/**
 * Takes nothing from the model on trust. A length stays only if its words are in the message and mean that length.
 * Everything else becomes a gap, and every gap becomes a question written by the code.
 */
export function checkReading(message: string, reading: Reading, stones: Stone[] = STONES): Draft {
  const text = plain(message);
  const isQuoted = (words: string | null): words is string => !!words && text.includes(plain(words));

  const trusted = (read: z.infer<typeof length>, limits: { min: number; max: number }): number | null => {
    if (read.inches === null || !isQuoted(read.words)) return null;
    const value = toQuarter(read.inches);
    const isMeant = lengthsIn(read.words).some((possible) => Math.abs(possible - value) <= 0.25);
    return isMeant && value >= limits.min && value <= limits.max ? value : null;
  };
  const cutouts = (count: number, mention: RegExp) => (mention.test(message) ? Math.min(Math.max(count, 0), LIMITS.cutouts) : 0);

  const counters = reading.counters.slice(0, MAX_COUNTERS).map((counter): DraftCounter => ({
    shape: counter.shape,
    runs: SHAPE_INFO[counter.shape].runs.map((_, i) => (counter.runs[i] ? trusted(counter.runs[i], LIMITS.run) : null)),
    depth: trusted(counter.depth, LIMITS.depth),
    backsplash: counter.backsplash && MENTIONS.backsplash.test(message),
    sinks: cutouts(counter.sinks, MENTIONS.sink),
    cooktops: cutouts(counter.cooktops, MENTIONS.cooktop),
  }));

  const isOurs = stones.some((stone) => stone.id === reading.stoneId);
  return { counters, stoneId: isOurs ? reading.stoneId : null, notes: reading.notes.filter(isQuoted).slice(0, 6), questions: questionsFor(counters) };
}
