import type { Db } from "@/lib/shared-state";
import { TIME_ZONE, TODAY, today } from "@/lib/clock";
import { seed } from "@/lib/data/seed";
import type { Data } from "@/lib/data/store";
import { PEOPLE, ROLES } from "@/lib/roles";
import { moveDates } from "./example";
import { uuidOf } from "./ids";
import { fillTables, insertRows, type CompanyTables } from "./table-state";

/** The tables count 1, 2, 3. On screen a quote is "Q-3" and a job is "J-3". */
const numberIn = (id: string) => Number(id.slice(2));

/** How the shop's data lies in the tables of supabase/migrations. */
export const companyTables: CompanyTables<Data> = {
  timeZone: TIME_ZONE,
  tables: [
    {
      name: "stones", key: ["id"],
      rows: ({ stones }) => stones.map(({ id, name, kind, color, finish, thicknessCm, veined, remnantTier, priceSqftCents, photoId, photographer }) => ({
        id, name, kind, color, finish, thickness_cm: thicknessCm, veined, remnant_tier: remnantTier, price_sqft_cents: priceSqftCents, photo_id: photoId, photographer,
      })),
    },
    { name: "stone_costs", key: ["stone_id"], rows: ({ stones }) => stones.map(({ id, costSqftCents }) => ({ stone_id: id, cost_sqft_cents: costSqftCents })) },
    {
      name: "slabs", key: ["lot"],
      rows: ({ slabs }) => slabs.map(({ lot, stoneId, widthIn, heightIn, rack, arrivedOn, parentLot, isRemnant, cutOn }) => ({
        lot, stone_id: stoneId, width_in: widthIn, height_in: heightIn, rack, arrived_on: arrivedOn, parent_lot: parentLot, is_remnant: isRemnant, cut_on: cutOn,
      })),
    },
    {
      name: "holds", key: ["id"],
      rows: ({ holds }) => holds.map(({ id, lot, customer, email, placedOn, lastDay, releasedOn }) => ({
        id: numberIn(id), lot, customer, email, placed_on: placedOn, last_day: lastDay, released_on: releasedOn,
      })),
    },
    {
      name: "quotes", key: ["number"],
      // The list has the newest quote on top, the table has it last.
      rows: ({ quotes }) => quotes.toReversed().map(({ number, customer, email, street, measureOn, pieces, lots, price, status, createdOn }) => ({
        number: numberIn(number), customer, email, street, measure_on: measureOn, pieces, lots, price, status, created_on: createdOn,
      })),
    },
    {
      name: "jobs", key: ["id"],
      rows: ({ jobs }) => jobs.map(({ id, quoteNumber, customer, title, cutOn, pieces, lots, moves, doneOn }) => ({
        id: numberIn(id), quote_number: quoteNumber && numberIn(quoteNumber), customer, title, cut_on: cutOn, pieces, lots, moves, done_on: doneOn,
      })),
    },
    {
      name: "messages", key: ["id"],
      rows: ({ messages }) => messages.map(({ id, sourceId, sender, receivedOn, text, reading, status }) => ({
        id: numberIn(id), source_id: sourceId, sender_name: sender.name, sender_company: sender.company, sender_email: sender.email, received_on: receivedOn, body: text, reading, status,
      })),
    },
  ],

  open(rows) {
    const cost = new Map(rows.stone_costs.map((row) => [row.stone_id, row.cost_sqft_cents]));
    return {
      stones: rows.stones.map((row) => ({
        id: row.id, name: row.name, kind: row.kind, color: row.color, finish: row.finish, thicknessCm: row.thickness_cm, veined: row.veined,
        remnantTier: row.remnant_tier, priceSqftCents: row.price_sqft_cents, costSqftCents: cost.get(row.id) ?? 0, photoId: row.photo_id, photographer: row.photographer,
      })) as Data["stones"],
      slabs: rows.slabs.map((row) => ({
        lot: row.lot, stoneId: row.stone_id, widthIn: row.width_in, heightIn: row.height_in, rack: row.rack, arrivedOn: row.arrived_on,
        parentLot: row.parent_lot, isRemnant: row.is_remnant, cutOn: row.cut_on,
      })) as Data["slabs"],
      holds: rows.holds.map((row) => ({
        id: `H-${row.id}`, lot: row.lot, customer: row.customer, email: row.email, placedOn: row.placed_on, lastDay: row.last_day, releasedOn: row.released_on,
      })) as Data["holds"],
      quotes: rows.quotes.toReversed().map((row) => ({
        number: `Q-${row.number}`, customer: row.customer, email: row.email, street: row.street, measureOn: row.measure_on, pieces: row.pieces, lots: row.lots,
        price: row.price, status: row.status, createdOn: row.created_on,
      })) as Data["quotes"],
      jobs: rows.jobs.map((row) => ({
        id: `J-${row.id}`, quoteNumber: row.quote_number === null ? null : `Q-${row.quote_number}`, customer: row.customer, title: row.title, cutOn: row.cut_on,
        pieces: row.pieces, lots: row.lots, moves: row.moves, doneOn: row.done_on,
      })) as Data["jobs"],
      messages: rows.messages.map((row) => ({
        id: `M-${row.id}`, sourceId: row.source_id, sender: { name: row.sender_name, company: row.sender_company, email: row.sender_email },
        receivedOn: row.received_on, text: row.body, reading: row.reading, status: row.status,
      })) as Data["messages"],
    };
  },
};

export async function addExample(db: Db) {
  await insertRows(db.query, "staff", ROLES.map((role) => ({ id: uuidOf(role), name: PEOPLE[role].name, role })));
  await fillTables(db, companyTables, moveDates(seed(), TODAY, today()));
}
