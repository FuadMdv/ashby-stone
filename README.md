# Ashby Stone Works

[![Checks](https://github.com/FuadMdv/ashby-stone/actions/workflows/checks.yml/badge.svg)](https://github.com/FuadMdv/ashby-stone/actions/workflows/checks.yml)

Software for a countertop fabricator with its own yard of stone slabs. The company, its customers and its lots are made up.

Two things cost such a shop money. Customers fall for a photograph of a slab that is sold or too small. And good
leftovers stand in the yard for months, because nobody remembers them when a small job comes in. Here every job is drawn
on the real slab, to scale, and what is left goes back on the rack as a remnant that the next small job can use.

![Cut plan](docs/cuts.png)

## Screens

| Office | |
| --- | --- |
| Home `/admin` | The waiting message worth the most, and the size it left out: drag it and the island grows in its own stone, and the price follows. Below, won and quoted money by week, a click on a week shows its quotes. |
| Yard `/admin/yard` | All racks at once. Each slab shows its own stone and is as tall as it is long; the strip at its foot says what happens to it. A click tells the slab in full: hold it, extend, release, open its cut plan. |
| Slabs `/admin/slabs` | All stones in a row; for the open one, one slab at large with its facts, and its other pieces at one scale. |
| Holds `/admin/holds` | The hold to decide on, with extend and release, above all holds on a calendar, where each bar is the stone itself. |
| Cut plan `/admin/cuts` | The customer's pieces on a photo of their stone. Drag a piece and waste, leftover and money follow. Type a measured size and the plan and price are worked out again. "Mark as cut" puts the leftover on the rack. |
| Quotes `/admin/quotes` | All quotes, each on its own stone, the waiting ones on top with the days they wait. One quote is a bill beside a plan of its slab. Accepting it books the slab and creates the job. |
| Messages `/admin/message` | Who waits for a quote, and what each message still lacks. A message becomes counters in inches, with questions for the missing sizes, then a choice of slabs and a saved quote. |

## Run it

```
npm install
npm run dev         # http://localhost:3000 opens the office
npm test            # rules, prices, roles, the database
npm run eval        # the message reader on recorded answers
```

No keys are needed. Data lives in memory and starts fresh when the server does. In the demo "today" is always November 17, 2026.
In the office you switch person in the top right corner: owner, yard manager or sales. The yard manager sees no quotes and starts at the yard.

## How it fits stone

`src/lib/fit.ts` places rectangles the way a bridge saw can cut them: every cut runs from edge to edge, the blade takes a
quarter inch, an inch of rough rim is left alone. Veined stone is never turned. A run that is too long is joined from two
parts, away from the sink. The planner keeps the sixteen best partial layouts at each step and prefers one large leftover
to three strips. The plan is good, not proven to be the best possible.

The browser and the server call the same function (`src/lib/job-plan.ts`). The browser needs it to follow the hand, the
server so that nobody can save a plan the saw could not cut.

## How the AI is kept honest

Claude (`claude-opus-5-6`) does one thing: it turns a message into shapes and lengths.

- Its answer has no field for a price. Prices come from `src/lib/price.ts`.
- With each length it must copy the words it came from. The code checks that these words are in the message and that they
  mean that length. If not, the length is dropped.
- Every gap becomes a question, written by the code. Nothing the model wrote itself is shown.
- A person sees the drawing, fills the gaps and saves the quote. Nothing is sent to a customer.

`npm run eval` runs seven cases, one of them with a hidden instruction. By default it uses recorded answers, so it tests
these checks and not the model. `npm run eval -- --live` asks the model thirteen messages, needs a key, and writes
accuracy, time and cost to `evals/RESULTS.md`. It has not been run yet, because no key was used.

## For a shop: its own tables and accounts

The demo needs no sign-in, and a visitor can look at it as any of the example people. With `COMPANY_DATABASE_URL` set, the
switch between people is gone: everybody signs in with an email and a password, "today" is the real day, and everything is
kept in the tables of `supabase/migrations`. Any Postgres works; on a plain one the setup adds the few parts of Supabase the
tables expect.

```
export COMPANY_DATABASE_URL=postgres://...
npm run db:setup -- --example     # tables, example people and their records, moved to this week
npm run account -- ellen@ashby.example "Ellen Harwood"
npm run build && npm start
```

Leave out `-- --example` for an empty shop, and add a role after the name to create the first person.

- Passwords are saved as scrypt hashes, session tokens as SHA-256 hashes. A session lasts 12 hours, and a new password ends all of them.
- After five wrong passwords the account waits 15 minutes. Whoever knows an email can cause that wait on purpose.
- There is no screen for accounts and no "forgot password": both go through `npm run account`.
- One change is saved at a time, and a page reads all the tables. That fits one office, not a chain of them.
- `tests/company.test.ts` runs in memory with PGlite, and in GitHub Actions on a Postgres 17 server with an ordinary user.
- No real company has worked on it yet.
- There is no screen for a new stone. It is added with SQL to `stones` and `stone_costs`, and `photo_id` is the id of an Unsplash photograph.
- Without `ANTHROPIC_API_KEY` the sizes of a message are typed in by hand.

### Messages straight from the mailbox

`POST /api/incoming-email` takes an email from another program. `docs/gmail.gs` is a ready Google Apps Script that hands over
every Gmail message with the label `quotes`; n8n, Zapier or a mail service can do the same.

- The body is JSON: `messageId`, `from`, `name`, `subject`, `text`. The header `x-timestamp` holds the time in seconds, and
  `x-signature` is `sha256=` plus the HMAC-SHA256 of `timestamp.body` in hex, made with `INCOMING_EMAIL_SECRET`. Requests older
  than five minutes are refused, and the same email is taken once.
- Claude reads it when it arrives. When Claude is away the message still waits in the list, and a person presses "Find the sizes".
- Saving a quote and answering its message is one step, so two people cannot answer the same message twice.
- An answered message is dropped after 30 days.
- It is tested with a pretend Claude and signed requests. It has not run on a real mailbox yet.

## The public demo

On a host with several servers the demo needs one Postgres database, or each server would show its own data.

1. Run `supabase/migrations/0002_public_demo.sql` in the database. The demo needs no other table.
2. Set `DATABASE_URL` on the host, and `ANTHROPIC_API_KEY` for live answers.

The whole state is one row (`src/lib/shared-state.ts`), and it starts over every day at 8:00 UTC and with every release. One change is
saved at a time. That is enough for a demo. A real customer gets the tables described above.

All visitors together get `AI_CALLS_PER_DAY` calls to Claude, 40 by default (`src/lib/claude-limit.ts`). After that the app works as it
does without a key.

## Limits

- The three example messages come with readings written by hand, not by Claude.
- Slabs of one stone share one photograph. A real yard would photograph each slab.
- No emails are sent. Messages come in, but the answer goes out from the shop's own mail.
- Pieces are rectangles. Curved islands and angled corners need a person.
