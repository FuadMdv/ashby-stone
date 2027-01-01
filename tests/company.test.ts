import { beforeAll, describe, expect, it, vi } from "vitest";
import { endSession, saveAccount, signIn, staffOf } from "@/company/accounts";
import { migrate } from "@/company/migrate";
import { tableState } from "@/company/table-state";
import { addExample, companyTables } from "@/company/tables";
import type * as Actions from "@/lib/actions";
import { TODAY } from "@/lib/clock";
import { seed } from "@/lib/data/seed";
import { memoryStore, READS, type Store } from "@/lib/data/store";
import { sharedStore, type Db } from "@/lib/shared-state";
import { openEmptyDatabase } from "./empty-database";

let db: Db;
let store: Store;
let actions: typeof Actions;
const state = () => tableState(db, companyTables);
const buyer = { customer: "Test Buyer", email: "buyer@mail.example" };

beforeAll(async () => {
  db = await openEmptyDatabase();
  await addExample(db);
  // The actions work with the store on the global object, here the one on the tables.
  store = (globalThis as { ashbyStore?: Store }).ashbyStore = sharedStore(state(), memoryStore, READS);
  vi.resetModules();
  actions = await import("@/lib/actions");
});

describe("the shop's own tables", () => {
  it("get each migration once", async () => {
    expect(await migrate(db, async (sql) => { if (sql.includes("insert into applied_migrations")) throw new Error("ran again"); })).toEqual([]);
  });

  it("give back everything the example put in", async () => {
    expect(await state().read()).toEqual(seed());
  });

  it("carry a sale from the quote to the saw and back to the rack", async () => {
    const vanity = { shape: "vanity" as const, runs: [49], depth: 22.5, backsplash: false, sinks: 1, cooktops: 0 };
    const quote = await actions.requestQuote({ lot: "2263", counters: [vanity], ...buyer, street: "Elm Street, Northside", measureOn: null });
    const job = await actions.decideQuote(quote.number, "accept");
    const racked = await actions.updateCut(job!.id, { action: "confirm", sizes: [], lots: job!.lots, moves: null });
    expect(racked.length).toBeGreaterThan(0);
    const [cut] = await db.query("select cut_on::text as cut_on from slabs where lot = '2263'");
    expect(cut.cut_on).toBe(TODAY);
    expect((await store.quotes())[0]).toMatchObject({ number: quote.number, status: "Accepted" });
  });

  it("answer a message once, also when two people save a quote for it", async () => {
    const vanity = { shape: "vanity" as const, runs: [49], depth: 22.5, backsplash: false, sinks: 1, cooktops: 0 };
    const before = (await store.quotes()).length;
    const save = () => actions.requestQuote({ lot: "2262", counters: [vanity], ...buyer, street: "Elm Street, Northside", measureOn: null, messageId: "M-42" });
    const both = await Promise.allSettled([save(), save()]);
    expect(both.map(({ status }) => status).sort()).toEqual(["fulfilled", "rejected"]);
    expect(await store.quotes()).toHaveLength(before + 1);
    expect(await db.query("select status from messages where id = 42")).toEqual([{ status: "Quoted" }]);
  });

  it("take an email from the mailbox once", async () => {
    const email = { sourceId: "<1@mail.example>", sender: { name: "Test Buyer", company: null, email: "buyer@mail.example" }, receivedOn: TODAY, text: "Vanity 49 in long, please.", reading: null, status: "Waiting" as const };
    expect((await Promise.all([store.addMessage(email), store.addMessage(email)])).sort()).toEqual([false, true]);
    expect((await store.messages()).at(-1)).toEqual({ id: "M-44", ...email });
  });

  it("let only one of two customers hold a slab", async () => {
    const both = await Promise.allSettled([actions.placeHold({ lot: "2264", ...buyer }), actions.placeHold({ lot: "2264", ...buyer })]);
    expect(both.map(({ status }) => status).sort()).toEqual(["fulfilled", "rejected"]);
  });

  it("save nothing when a step is refused", async () => {
    await expect(state().change((data) => { data.jobs.pop(); throw new Error("refused"); })).rejects.toThrow("refused");
    expect((await store.jobs()).length).toBe(seed().jobs.length + 1);
  });
});


describe("sign-in", () => {
  const PASSWORD = "a long test password";
  const EMAIL = "somebody@company.example";
  let staffId: string;
  beforeAll(async () => {
    staffId = String((await db.query("select id from staff order by name limit 1"))[0].id);
    await saveAccount(db, staffId, "Somebody@Company.example", PASSWORD);
  });

  it("opens a session, keeps only its hash and ends it", async () => {
    const token = await signIn(db, EMAIL, PASSWORD);
    expect((await staffOf(db, token))?.id).toBe(staffId);
    expect(await db.query("select 1 from sessions where token_hash = $1", [token])).toEqual([]);
    await endSession(db, token);
    expect(await staffOf(db, token)).toBeNull();
  });

  it("answers the same to a wrong password and an unknown email, and refuses a short password", async () => {
    for (const email of [EMAIL, "nobody@company.example"]) await expect(signIn(db, email, "wrong")).rejects.toThrow("The email or the password is wrong.");
    await expect(saveAccount(db, staffId, EMAIL, "short")).rejects.toThrow(/12 characters/);
  });

  it("locks the account after five wrong tries, and a new password opens it and ends old sessions", async () => {
    const token = await signIn(db, EMAIL, PASSWORD);
    await Promise.allSettled(Array.from({ length: 8 }, () => signIn(db, EMAIL, "wrong")));
    await expect(signIn(db, EMAIL, PASSWORD)).rejects.toThrow(/Too many tries/);
    await saveAccount(db, staffId, EMAIL, PASSWORD);
    expect(await staffOf(db, token)).toBeNull();
    await signIn(db, EMAIL, PASSWORD);
  });
});
