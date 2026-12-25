import { monthDay, shortDay } from "./clock";
import { isActive } from "./holds";
import type { Hold, Job, Slab } from "./types";

/** `act` means someone has to do something today. */
export type SlabStatus = { word: string; state: "free" | "held" | "act" | "booked" | "gone" };

export function slabStatus(slab: Slab, holds: Hold[], jobs: Job[], today: string): SlabStatus {
  if (slab.cutOn) return { word: `Cut ${monthDay(slab.cutOn)}`, state: "gone" };

  const job = jobs.find((j) => !j.doneOn && j.lots.includes(slab.lot));
  if (job) return { word: `To cut ${shortDay(job.cutOn)}`, state: "booked" };

  const hold = holds.find((h) => h.lot === slab.lot && isActive(h, today));
  if (hold?.lastDay === today) return { word: "Hold ends today", state: "act" };
  if (hold) return { word: `Held until ${shortDay(hold.lastDay)}`, state: "held" };
  return { word: "In stock", state: "free" };
}
