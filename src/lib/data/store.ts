import type { Hold, Job, Message, Quote, QuoteStatus, Slab, Stone } from "../types";
import { daysBetween } from "../clock";
import { database, postgresState, sharedStore } from "../shared-state";
import { companyDatabase } from "@/company/database";
import { tableState } from "@/company/table-state";
import { companyTables } from "@/company/tables";
import { seed } from "./seed";

export type Data = { stones: Stone[]; slabs: Slab[]; holds: Hold[]; quotes: Quote[]; jobs: Job[]; messages: Message[] };

/** Everything the app asks of its data. The rules are written once: src/company runs them on a shop's own tables too. */
export interface Store {
  stones(): Promise<Stone[]>;
  slabs(): Promise<Slab[]>;
  holds(): Promise<Hold[]>;
  quotes(): Promise<Quote[]>;
  jobs(): Promise<Job[]>;
  messages(): Promise<Message[]>;

  addSlab(slab: Slab): Promise<boolean>;
  /** False when the lot already has an active hold: the database, not the caller, has the last word. */
  addHold(hold: Omit<Hold, "id">, today: string): Promise<Hold | null>;
  updateHold(id: string, change: Partial<Pick<Hold, "lastDay" | "releasedOn">>): Promise<void>;
  /** With a message it answers that one too, in the same step. Null when the message already has an answer. */
  addQuote(quote: Omit<Quote, "number">, messageId?: string): Promise<Quote | null>;
  setQuoteStatus(number: string, status: QuoteStatus): Promise<void>;
  /** False when this email is here already. Answered messages older than a month are dropped at the same time. */
  addMessage(message: Omit<Message, "id">): Promise<boolean>;
  /** False when the message no longer waits. */
  closeMessage(id: string): Promise<boolean>;
  addJob(job: Omit<Job, "id">): Promise<Job>;
  updateJob(id: string, change: Pick<Job, "pieces" | "lots" | "moves">): Promise<void>;
  /** Marks the job done and its slabs cut, and puts the new remnants on the rack, all or nothing. */
  finishJob(id: string, result: Pick<Job, "pieces" | "lots" | "moves"> & { remnants: Omit<Slab, "lot">[]; on: string }): Promise<Slab[] | null>;
}

const DAYS_TO_KEEP_MESSAGES = 30;

const numberIn = (id: string) => Number(id.replace(/\D/g, ""));
const nextId = (prefix: string, ids: string[]) => `${prefix}-${Math.max(0, ...ids.map(numberIn)) + 1}`;

export function memoryStore(data: Data = seed()): Store {
  const copy = async <T>(value: T): Promise<T> => structuredClone(value);
  const settle = (messageId: string, status: "Quoted" | "Closed") => {
    const message = data.messages.find((m) => m.id === messageId);
    if (message?.status !== "Waiting") return false;
    message.status = status;
    return true;
  };

  return {
    stones: () => copy(data.stones),
    slabs: () => copy(data.slabs),
    holds: () => copy(data.holds),
    quotes: () => copy(data.quotes),
    jobs: () => copy(data.jobs),
    messages: () => copy(data.messages),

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
    async addQuote(quote, messageId) {
      if (messageId && !settle(messageId, "Quoted")) return null;
      const added = { number: nextId("Q", data.quotes.map((q) => q.number)), ...quote };
      data.quotes.unshift(added);
      return copy(added);
    },
    async setQuoteStatus(number, status) {
      data.quotes.find((q) => q.number === number)!.status = status;
    },
    async addMessage(message) {
      if (message.sourceId && data.messages.some((m) => m.sourceId === message.sourceId)) return false;
      const id = nextId("M", data.messages.map((m) => m.id));
      data.messages = data.messages.filter((m) => m.status === "Waiting" || daysBetween(m.receivedOn, message.receivedOn) <= DAYS_TO_KEEP_MESSAGES);
      data.messages.push({ id, ...message });
      return true;
    },
    closeMessage: async (id) => settle(id, "Closed"),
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

export const READS = ["stones", "slabs", "holds", "quotes", "jobs", "messages"] as const;

function openStore(): Store {
  const company = companyDatabase();
  if (company) return sharedStore(tableState(company, companyTables), memoryStore, READS);
  const db = database();
  return db ? sharedStore(postgresState<Data>(db, seed), memoryStore, READS) : memoryStore();
}

// The dev server reloads modules on every edit; the global keeps one yard alive between reloads.
const shared = globalThis as { ashbyStore?: Store };
export const store: Store = (shared.ashbyStore ??= openStore());
