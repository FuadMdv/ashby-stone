import type { Hold, Job, Quote, QuoteStatus, Slab, Stone } from "../types";
import { database, postgresState, sharedStore } from "../shared-state";
import { seed } from "./seed";

/** Everything the app asks of its database. For a real yard, these methods are written once more on the tables in supabase/migrations. */
export interface Store {
  stones(): Promise<Stone[]>;
  slabs(): Promise<Slab[]>;
  holds(): Promise<Hold[]>;
  quotes(): Promise<Quote[]>;
  jobs(): Promise<Job[]>;

  addSlab(slab: Slab): Promise<boolean>;
  /** False when the lot already has an active hold: the database, not the caller, has the last word. */
  addHold(hold: Omit<Hold, "id">, today: string): Promise<Hold | null>;
  updateHold(id: string, change: Partial<Pick<Hold, "lastDay" | "releasedOn">>): Promise<void>;
  addQuote(quote: Omit<Quote, "number">): Promise<Quote>;
  setQuoteStatus(number: string, status: QuoteStatus): Promise<void>;
  addJob(job: Omit<Job, "id">): Promise<Job>;
  updateJob(id: string, change: Pick<Job, "pieces" | "lots" | "moves">): Promise<void>;
  /** Marks the job done and its slabs cut, and puts the new remnants on the rack, all or nothing. */
  finishJob(id: string, result: Pick<Job, "pieces" | "lots" | "moves"> & { remnants: Omit<Slab, "lot">[]; on: string }): Promise<Slab[] | null>;
}

const numberIn = (id: string) => Number(id.replace(/\D/g, ""));
const nextId = (prefix: string, ids: string[]) => `${prefix}-${Math.max(0, ...ids.map(numberIn)) + 1}`;

export function memoryStore(data = seed()): Store {
  const copy = async <T>(value: T): Promise<T> => structuredClone(value);

  return {
    stones: () => copy(data.stones),
    slabs: () => copy(data.slabs),
    holds: () => copy(data.holds),
    quotes: () => copy(data.quotes),
    jobs: () => copy(data.jobs),

    async addSlab(slab) {
      if (data.slabs.some((s) => s.lot === slab.lot)) return false;
      data.slabs.push(slab);
      return true;
    },
    async addHold(hold, today) {
      if (data.holds.some((h) => h.lot === hold.lot && h.releasedOn === null && h.lastDay >= today)) return null;
      const added = { id: nextId("H", data.holds.map((h) => h.id)), ...hold };
      data.holds.push(added);
      return copy(added);
    },
    async updateHold(id, change) {
      Object.assign(data.holds.find((h) => h.id === id)!, change);
    },
    async addQuote(quote) {
      const added = { number: nextId("Q", data.quotes.map((q) => q.number)), ...quote };
      data.quotes.unshift(added);
      return copy(added);
    },
    async setQuoteStatus(number, status) {
      data.quotes.find((q) => q.number === number)!.status = status;
    },
    async addJob(job) {
      const added = { id: nextId("J", data.jobs.map((j) => j.id)), ...job };
      data.jobs.push(added);
      return copy(added);
    },
    async updateJob(id, change) {
      Object.assign(data.jobs.find((j) => j.id === id)!, change);
    },
    async finishJob(id, { remnants, on, ...cut }) {
      const job = data.jobs.find((j) => j.id === id)!;
      if (job.doneOn) return null;
      Object.assign(job, cut, { doneOn: on });
      for (const slab of data.slabs) if (cut.lots.includes(slab.lot)) slab.cutOn = on;
      const added = remnants.map((remnant): Slab => {
        const lot = nextId("R", data.slabs.filter((s) => s.isRemnant).map((s) => s.lot));
        const slab = { lot, ...remnant };
        data.slabs.push(slab);
        return slab;
      });
      return copy(added);
    },
  };
}

function openStore(): Store {
  const db = database();
  return db ? sharedStore(postgresState(db, seed), memoryStore, ["stones", "slabs", "holds", "quotes", "jobs"]) : memoryStore();
}

// The dev server reloads modules on every edit; the global keeps one yard alive between reloads.
const shared = globalThis as { ashbyStore?: Store };
export const store: Store = (shared.ashbyStore ??= openStore());
