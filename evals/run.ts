import { isDeepStrictEqual } from "node:util";
import { askModel } from "../src/lib/ai/read-message";
import { checkReading, readingSchema } from "../src/lib/ai/reading";
import { CASES, type EvalCase } from "./cases";
import { LIVE_CASES } from "./live-cases";
import { measureCalls } from "./measure";

// Offline by default: recorded answers go through the same checks as live ones.
// `npm run eval -- --live` asks the model and needs ANTHROPIC_API_KEY.
const isLive = process.argv.includes("--live");
const cases: EvalCase[] = isLive ? [...CASES.filter((c) => !c.isOnlyRecorded), ...LIVE_CASES] : CASES;
const save = isLive ? measureCalls() : null;
const failed: string[] = [];

for (const { name, message, recorded, expected } of cases) {
  const reading = isLive ? await askModel(message) : readingSchema.parse(recorded);
  const draft = checkReading(message, reading);
  const wrong = Object.entries(expected).filter(([key, value]) => !isDeepStrictEqual(draft[key as keyof typeof draft], value));
  console.log(`${wrong.length ? "FAIL" : "ok  "} ${name}`);
  for (const [key, value] of wrong) console.log(`     ${key}: expected ${JSON.stringify(value)}, got ${JSON.stringify(draft[key as keyof typeof draft])}`);
  if (wrong.length) failed.push(name);
}

console.log(`${cases.length - failed.length} of ${cases.length} passed (${isLive ? "live model" : "recorded answers"})`);
await save?.({ passed: cases.length - failed.length, total: cases.length, failed });
process.exitCode = failed.length ? 1 : 0;
