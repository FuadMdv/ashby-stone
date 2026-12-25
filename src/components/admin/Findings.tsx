import type { DraftCounter } from "@/lib/ai/reading";
import { inches } from "@/lib/inches";
import { SHAPE_INFO } from "@/lib/layout";

type Found = { text: string; missing?: string };
type Reading = { counters: DraftCounter[]; stoneName: string | null; notes: string[] };

const nameOf = ({ shape }: DraftCounter) => (shape === "l" || shape === "u" ? SHAPE_INFO[shape].name : SHAPE_INFO[shape].name.toLowerCase());
const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;
const sum = (counters: DraftCounter[], part: "sinks" | "cooktops") => counters.reduce((total, counter) => total + counter[part], 0);

/** Lengths of all counters in one line, and the counters that still lack one. */
function lengths(counters: DraftCounter[], pick: (counter: DraftCounter) => (number | null)[]): Found {
  const known = counters.flatMap(pick).filter((length) => length !== null);
  const open = counters.filter((counter) => pick(counter).includes(null)).map(nameOf);
  return { text: known.length ? `${known.map(inches).join(", ")} in` : "", missing: open.length ? `${open.join(", ")}: ?` : undefined };
}

/** What is looked for in a message, in the order a counter is measured. */
const LINES: { label: string; find: (reading: Reading) => Found }[] = [
  { label: "Shape", find: ({ counters }) => ({ text: counters.map(nameOf).join(", ") }) },
  { label: "Lengths", find: ({ counters }) => lengths(counters, (counter) => counter.runs) },
  { label: "Depth", find: ({ counters }) => lengths(counters, (counter) => [counter.depth]) },
  {
    label: "Openings",
    find: ({ counters }) => ({ text: [sum(counters, "sinks") && plural(sum(counters, "sinks"), "sink"), sum(counters, "cooktops") && plural(sum(counters, "cooktops"), "cooktop")].filter(Boolean).join(", ") }),
  },
  { label: "Backsplash", find: ({ counters }) => ({ text: counters.filter((counter) => counter.backsplash).map(nameOf).join(", ") }) },
  { label: "Stone", find: ({ stoneName }) => ({ text: stoneName ?? "" }) },
  { label: "Other wishes", find: ({ notes }) => ({ text: notes.join(" ") }) },
];

/** What the message says, line by line, and what it leaves out. */
export function Findings({ reading }: { reading: Reading }) {
  return (
    <dl className="findings">
      {LINES.map(({ label, find }) => {
        const { text, missing } = find(reading);
        return (
          <div key={label}>
            <dt>{label}</dt>
            <dd>
              {text} {missing && <span className="bad">{missing}</span>}
              {!text && !missing && <span className="quiet">Not mentioned</span>}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}
