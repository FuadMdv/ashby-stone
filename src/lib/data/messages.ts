import { EXAMPLE } from "../ai/example";
import type { Message } from "../types";

const unsaid = { inches: null, words: null };

/** Example messages. The readings were written by hand in the model's format; they did not come from Claude. */
export const MESSAGES: Message[] = [
  {
    id: "M-41", sourceId: null, sender: { name: "Soren Malloy", company: null, email: "soren@mail.example" }, receivedOn: "2026-11-16", status: "Waiting",
    text: `Hello, do you still have Alpine Green? It is for a galley kitchen. One side is 9 ft, the other I can only measure tonight. 25 in deep, one sink on the long side.`,
    reading: {
      counters: [{ shape: "galley", runs: [{ inches: 108, words: "9 ft" }, unsaid], depth: { inches: 25, words: "25 in deep" }, backsplash: false, sinks: 1, cooktops: 0 }],
      stoneId: "alpine",
      notes: [],
    },
  },
  {
    id: "M-42", sourceId: null, sender: { name: "Blythe Kerrigan", company: "Kerrigan Interiors", email: "blythe@kerrigan.example" }, receivedOn: "2026-11-16", status: "Waiting",
    text: `Good afternoon, we need a bathroom vanity in Snowfield, 49 in long and 22 1/2" deep, one sink.
The bathroom opens on December 9.`,
    reading: {
      counters: [{ shape: "vanity", runs: [{ inches: 49, words: "49 in long" }], depth: { inches: 22.5, words: '22 1/2" deep' }, backsplash: false, sinks: 1, cooktops: 0 }],
      stoneId: "snowfield",
      notes: ["The bathroom opens on December 9."],
    },
  },
  { id: "M-43", sourceId: null, sender: { ...EXAMPLE.sender, email: "rob@fernhill.example" }, receivedOn: "2026-11-17", status: "Waiting", text: EXAMPLE.message, reading: EXAMPLE.reading },
];
