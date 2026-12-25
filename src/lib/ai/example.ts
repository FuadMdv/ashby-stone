import type { Reading } from "./reading";

/** A contractor's message with a recorded answer of the model. The office shows it when no API key is set. */
export const EXAMPLE: { sender: { name: string; company: string }; message: string; reading: Reading } = {
  sender: { name: "Rob", company: "Fernhill Builders" },
  message: `Hi, Rob from Fernhill Builders. L kitchen for a client in Westfield, 10 ft and 7 ft along the walls, 25 1/2" deep, undermount sink on the long side, 4" backsplash.
Also an island, 6 ft long, she has not decided how wide yet. She likes the Taj Mahal.
Cabinets go in on December 4.`,
  reading: {
    counters: [
      {
        shape: "l",
        runs: [{ inches: 120, words: "10 ft" }, { inches: 84, words: "7 ft" }],
        depth: { inches: 25.5, words: '25 1/2" deep' },
        backsplash: true,
        sinks: 1,
        cooktops: 0,
      },
      { shape: "island", runs: [{ inches: 72, words: "6 ft long" }], depth: { inches: null, words: null }, backsplash: false, sinks: 0, cooktops: 0 },
    ],
    stoneId: "taj",
    notes: ["Cabinets go in on December 4."],
  },
};
