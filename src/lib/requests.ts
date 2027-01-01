import { z } from "zod";
import { counterProblem, LIMITS, SHAPE_INFO, SHAPES, type Counter } from "./layout";
import { ROLES } from "./roles";

/** The shape of everything the browser may send. */

const inch = (limits: { min: number; max: number }) => z.number().min(limits.min).max(limits.max).multipleOf(0.25);

export const counterSchema = z
  .object({
    shape: z.enum(SHAPES),
    runs: z.array(inch(LIMITS.run)).min(1).max(3),
    depth: inch(LIMITS.depth),
    backsplash: z.boolean(),
    sinks: z.number().int().min(0).max(LIMITS.cutouts),
    cooktops: z.number().int().min(0).max(LIMITS.cutouts),
  })
  .superRefine((counter, context) => {
    if (counter.runs.length !== SHAPE_INFO[counter.shape].runs.length) {
      context.addIssue({ code: "custom", message: "This shape needs a different number of walls." });
      return;
    }
    const problem = counterProblem(counter);
    if (problem) context.addIssue({ code: "custom", message: problem });
  }) satisfies z.ZodType<Counter>;

const counters = z.array(counterSchema).min(1).max(4);
const lot = z.string().regex(/^(R-)?\d{3,5}$/, "Unknown lot number.");
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date.");
const person = {
  customer: z.string().trim().min(2, "Enter a name.").max(80),
  email: z.email("Enter an email address.").max(120),
};

export const matchRequest = z.object({ counters });
export const holdRequest = z.object({ lot, ...person });
export const holdChange = z.object({ action: z.enum(["extend", "release"]) });
export const quoteRequest = z.object({
  lot,
  counters,
  ...person,
  street: z.string().trim().min(3, "Enter a street and district.").max(120),
  measureOn: day.nullable(),
  /** The message this quote answers. */
  messageId: z.string().max(20).optional(),
});
export const quoteChange = z.object({ action: z.enum(["accept", "close"]) });
export const slabRequest = z.object({
  lot: z.string().regex(/^\d{4}$/, "A lot number has four digits."),
  stoneId: z.string().max(40),
  widthIn: inch({ min: 40, max: 140 }),
  heightIn: inch({ min: 30, max: 90 }),
  rack: z.enum(["A", "B", "C", "D", "E"]),
});
export const cutRequest = z.object({
  action: z.enum(["save", "confirm"]),
  lots: z.array(lot).min(1).max(2),
  moves: z.array(z.object({ pieceId: z.string().max(6), lot, x: z.number().min(0).max(140), y: z.number().min(0).max(140), turned: z.boolean() })).max(30).nullable(),
  sizes: z.array(z.object({ id: z.string().max(4), widthIn: inch({ min: 2, max: LIMITS.run.max }), depthIn: inch({ min: 2, max: LIMITS.depth.max }) })).max(24),
});
export const messageRequest = z.object({ message: z.string().trim().min(10, "Paste the whole message.").max(4000, "The message is too long.") });
export const messageChange = z.object({ action: z.literal("close") });
export const sessionRequest = z.object({ role: z.enum(ROLES) });

export type CutRequest = z.infer<typeof cutRequest>;
export type QuoteRequest = z.infer<typeof quoteRequest>;
export type SlabRequest = z.infer<typeof slabRequest>;
