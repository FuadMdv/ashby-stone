import { isDeepStrictEqual } from "node:util";
import { askModel } from "../src/lib/ai/read-message";
import { checkReading, readingSchema } from "../src/lib/ai/reading";
import { CASES } from "./cases";

// Offline by default: recorded answers go through the same checks as live ones.
// `npm run eval -- --live` asks the model and needs ANTHROPIC_API_KEY.
const isLive = process.argv.includes("--live");
let failed = 0;

for (const { name, message, recorded, expected } of CASES) {
  const reading = isLive ? await askModel(message) : readingSchema.parse(recorded);
  const draft = checkReading(message, reading);
  const wrong = Object.entries(expected).filter(([key, value]) => !isDeepStrictEqual(draft[key as keyof typeof draft], value));
  console.log(`${wrong.length ? "FAIL" : "ok  "} ${name}`);
  for (const [key, value] of wrong) console.log(`     ${key}: expected ${JSON.stringify(value)}, got ${JSON.stringify(draft[key as keyof typeof draft])}`);
  if (wrong.length) failed += 1;
}

console.log(`${CASES.length - failed} of ${CASES.length} passed (${isLive ? "live model" : "recorded answers"})`);
process.exitCode = failed ? 1 : 0;
