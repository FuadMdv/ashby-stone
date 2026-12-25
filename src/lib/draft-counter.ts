import type { DraftCounter } from "./ai/reading";
import { inches, toQuarter } from "./inches";
import { counterProblem, LIMITS, SHAPE_INFO, type Counter, type Shape } from "./layout";

/** A counter with the usual sizes, for people who start from a shape and edit the numbers. */
export function standardCounter(shape: Shape): Counter {
  const info = SHAPE_INFO[shape];
  return { shape, runs: info.runs.map((run) => run.standard), depth: info.standardDepth, backsplash: false, sinks: shape === "island" ? 0 : 1, cooktops: 0 };
}

/** The counter with usual sizes where the message left a gap, so there is always something to draw and to price. */
export const withUsualSizes = (draft: DraftCounter) => ({
  ...draft,
  runs: draft.runs.map((run, i) => run ?? SHAPE_INFO[draft.shape].runs[i].standard),
  depth: draft.depth ?? SHAPE_INFO[draft.shape].standardDepth,
});

/** Puts a length a person typed into every gap of the draft. */
export const fillGaps = (draft: DraftCounter, length: number): DraftCounter => ({ ...draft, runs: draft.runs.map((run) => run ?? length), depth: draft.depth ?? length });

/** What to ask the customer, one question per gap. */
export function questionsFor(counters: DraftCounter[]): string[] {
  if (counters.length === 0) return ["What is the shape of the counter, and how long is each wall?"];
  return counters.flatMap((counter) => {
    const info = SHAPE_INFO[counter.shape];
    // "Island" becomes "island" inside a sentence; "L shape" stays as it is.
    const name = counter.shape === "straight" ? "straight counter" : info.name.replace(/^[A-Z](?=[a-z])/, (first) => first.toLowerCase());
    const questions = counter.runs.flatMap((run, i) => {
      if (run !== null) return [];
      return [counter.runs.length === 1 ? `How long is the ${name}?` : `How long is wall ${"ABC"[i]} of the ${name}?`];
    });
    if (counter.depth === null) questions.push(`How ${info.depthLabel === "Width" ? "wide" : "deep"} is the ${name}? Most are ${inches(info.standardDepth)} in.`);
    return questions;
  });
}

const isWithin = (value: number, { min, max }: { min: number; max: number }) => value >= min && value <= max;

/** The finished counter, or in words what is still missing. */
export function finishCounter(draft: DraftCounter): { counter: Counter } | { problem: string } {
  const info = SHAPE_INFO[draft.shape];
  const runs: number[] = [];
  for (const [i, run] of draft.runs.entries()) {
    if (run === null || !isWithin(run, LIMITS.run)) return { problem: `${info.runs[i].label} must be between ${LIMITS.run.min} and ${LIMITS.run.max} in.` };
    runs.push(toQuarter(run));
  }
  if (draft.depth === null || !isWithin(draft.depth, LIMITS.depth)) return { problem: `${info.depthLabel} must be between ${LIMITS.depth.min} and ${LIMITS.depth.max} in.` };
  const counter: Counter = { ...draft, runs, depth: toQuarter(draft.depth) };
  const problem = counterProblem(counter);
  return problem ? { problem } : { counter };
}

/** Sizes travel in the address, so a page can be shared or reloaded. Nothing personal goes there. */
export function counterToQuery(counter: Counter): string {
  return new URLSearchParams({
    shape: counter.shape,
    runs: counter.runs.join("x"),
    depth: String(counter.depth),
    splash: counter.backsplash ? "1" : "0",
    sinks: String(counter.sinks),
    cooktops: String(counter.cooktops),
  }).toString();
}

type Query = Record<string, string | string[] | undefined>;

/** Reads the address back. Anything odd falls back to a usual kitchen instead of an error page. */
export function counterFromQuery(query: Query): Counter {
  const shape = Object.keys(SHAPE_INFO).find((name) => name === query.shape) as Shape | undefined;
  const standard = standardCounter(shape ?? "l");
  if (!shape || typeof query.runs !== "string") return standard;
  const runs = query.runs.split("x").map(Number);
  if (runs.length !== standard.runs.length || !runs.every(Number.isFinite)) return standard;
  const count = (value: unknown) => Math.min(LIMITS.cutouts, Math.max(0, Math.trunc(Number(value)) || 0));
  const finished = finishCounter({
    shape, runs, depth: Number(query.depth) || standard.depth, backsplash: query.splash === "1", sinks: count(query.sinks), cooktops: count(query.cooktops),
  });
  return "counter" in finished ? finished.counter : standard;
}
