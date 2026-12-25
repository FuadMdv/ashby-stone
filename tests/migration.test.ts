import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { btree_gist } from "@electric-sql/pglite/contrib/btree_gist";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

let db: PGlite;

/** Runs a query the way Supabase would for someone signed in with this role. */
async function as(role: string | null, sql: string) {
  const claims = role ? JSON.stringify({ app_metadata: { role } }) : "";
  return db.transaction(async (tx) => {
    await tx.query("select set_config('request.jwt.claims', $1, true)", [claims]);
    await tx.exec("set local role visitor");
    return tx.query(sql);
  });
}

beforeAll(async () => {
  db = await PGlite.create({ extensions: { btree_gist } });
  await db.exec(readFileSync(new URL("../supabase/migrations/0001_yard.sql", import.meta.url), "utf8"));
  await db.exec(`
    create role visitor;
    grant select, insert, update, delete on all tables in schema public to visitor;
    insert into stones values ('luna', 'Luna Pearl', 'Granite', 'Grey', 'Polished', 3, false, 'standard', 4800, 'photo-1', 'Someone');
    insert into stone_costs values ('luna', 1700);
    insert into slabs (lot, stone_id, width_in, height_in, rack, arrived_on) values ('2251', 'luna', 126, 63, 'C', '2026-11-05'), ('2252', 'luna', 126, 63, 'C', '2026-11-05');
    insert into holds (lot, customer, email, placed_on, last_day) values ('2251', 'Joan Tilley', 'joan@mail.example', '2026-11-14', '2026-11-17');
    insert into quotes (customer, email, street, pieces, lots, price, created_on) values ('Anil Patel', 'patel@mail.example', 'Quarry Road', '[]', '{2252}', '{}', '2026-11-16');
  `);
}, 60_000);
afterAll(() => db.close());

const hold = (lot: string, from: string, to: string) => `insert into holds (lot, customer, email, placed_on, last_day) values ('${lot}', 'Leon Pryor', 'bell@mail.example', '${from}', '${to}')`;

describe("rules in the database", () => {
  it("refuses a second hold on the same days", async () => {
    await expect(db.exec(hold("2251", "2026-11-17", "2026-11-20"))).rejects.toThrow(/exclusion/);
  });

  it("allows the next hold a day later, or as soon as the first is released", async () => {
    await db.exec(`begin; ${hold("2251", "2026-11-18", "2026-11-21")}; rollback;`);
    await db.exec(`begin; update holds set released_on = '2026-11-15' where lot = '2251'; ${hold("2251", "2026-11-15", "2026-11-18")}; rollback;`);
  });

  it("refuses a hold longer than ten days and a slab with a silly size", async () => {
    await expect(db.exec(hold("2252", "2026-11-01", "2026-11-12"))).rejects.toThrow(/check/);
    await expect(db.exec("insert into slabs (lot, stone_id, width_in, height_in, rack, arrived_on) values ('2299', 'luna', 1260, 63, 'C', '2026-11-05')")).rejects.toThrow(/check/);
  });
});

describe("row level security", () => {
  it("shows a visitor the slabs, but no cost, holds or quotes", async () => {
    expect((await as(null, "select * from slabs")).rows).toHaveLength(2);
    for (const table of ["stone_costs", "holds", "quotes", "jobs"]) expect((await as(null, `select * from ${table}`)).rows).toHaveLength(0);
  });

  it("shows cost to the yard and quotes to sales, not the other way round", async () => {
    expect((await as("yard", "select * from stone_costs")).rows).toHaveLength(1);
    expect((await as("sales", "select * from stone_costs")).rows).toHaveLength(0);
    expect((await as("sales", "select * from quotes")).rows).toHaveLength(1);
    expect((await as("yard", "select * from quotes")).rows).toHaveLength(0);
  });

  it("lets only the yard and the owner add slabs", async () => {
    const add = (lot: string) => `insert into slabs (lot, stone_id, width_in, height_in, rack, arrived_on) values ('${lot}', 'luna', 126, 63, 'C', '2026-11-17')`;
    await expect(as("sales", add("2301"))).rejects.toThrow(/row-level security/);
    await expect(as(null, add("2302"))).rejects.toThrow(/row-level security/);
    await expect(as("yard", add("2303"))).resolves.toBeDefined();
  });

  it("does not let the yard extend a hold", async () => {
    const extend = "update holds set last_day = '2026-11-20' where lot = '2251' returning id";
    expect((await as("yard", extend)).rows).toHaveLength(0);
    expect((await as("sales", extend)).rows).toHaveLength(1);
  });
});
