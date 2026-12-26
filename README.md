# Ashby Stone Works

Software for a countertop fabricator with its own yard of stone slabs. The company, its customers and its lots are made up.

Two things cost such a shop money. Customers fall for a photograph of a slab that is sold or too small. And good
leftovers stand in the yard for months, because nobody remembers them when a small job comes in. Here every job is drawn
on the real slab, to scale, and what is left goes back on the rack as a remnant that the website sells.

![Cut plan](docs/cuts.png)

## Screens

| Office | |
| --- | --- |
| Home `/admin` | The size a contractor left out: drag it and the island grows in its own stone, and the price follows. Below, won and quoted money by week, a click on a week shows its quotes. |
| Yard `/admin/yard` | All racks at once. Each slab shows its own stone and is as tall as it is long; the strip at its foot says what happens to it. A click tells the slab in full: hold it, extend, release, open its cut plan. |
| Slabs `/admin/slabs` | All stones in a row; for the open one, one slab at large with its facts, and its other pieces at one scale. |
| Holds `/admin/holds` | The hold to decide on, with extend and release, above all holds on a calendar, where each bar is the stone itself. |
| Cut plan `/admin/cuts` | The customer's pieces on a photo of their stone. Drag a piece and waste, leftover and money follow. Type a measured size and the plan and price are worked out again. "Mark as cut" puts the leftover on the rack. |
| Quotes `/admin/quotes` | All quotes, each on its own stone, the waiting ones on top with the days they wait. One quote is a bill beside a plan of its slab. Accepting it books the slab and creates the job. |
| Read a message `/admin/message` | A contractor's message becomes counters in inches, with questions for what is missing. The example opens already read. |

![Public home](docs/home.png)

| Public site | |
| --- | --- |
| Home `/site` | The visitor's counter from above, in the very stone it would be cut from. Type the wall lengths beside it, tap another stone, and the installed price follows. |
| All stones `/find` | Every stone that fits, all slabs at one scale, each with the pieces drawn on it and the price. Sizes and filters open on demand. |
| Slab `/stones/[lot]` | The pieces on the slab, the finished counter, or the bare stone. The price opens line by line. A hold keeps the slab for three days. |
| Quote `/quote` | Four fields beside the counter and its price. The request arrives in the office. |

## Run it

```
npm install
npm run dev         # http://localhost:3000 opens the office, /site the public site
npm test            # rules, prices, roles, the database
npm run eval        # the message reader on recorded answers
```

No keys are needed. Data lives in memory and starts fresh when the server does. "Today" is fixed to November 17, 2026.
In the office you switch person at the bottom of the menu: owner, yard manager or sales. The yard manager sees no quotes and starts at the yard.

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
these checks and not the model. `npm run eval -- --live` asks the model and needs a key. It has not been run for this
repository, because no key was used.

## The public demo

On a host with several servers the demo needs one Postgres database, or each server would show its own data.

1. Run `supabase/migrations/0002_public_demo.sql` in the database. The demo needs no other table.
2. Set `DATABASE_URL` on the host, and `ANTHROPIC_API_KEY` for live answers.

The whole state is one row (`src/lib/shared-state.ts`), and it starts over every day at 8:00 UTC and with every release. One change is
saved at a time. That is enough for a demo. A real customer gets the tables from the other migration files.

All visitors together get `AI_CALLS_PER_DAY` calls to Claude, 40 by default (`src/lib/claude-limit.ts`). After that the app works as it
does without a key.

## Limits

- The message on the home screen is one saved example. There is no inbox behind it yet, so it stays after its quote is saved.
- Signing in is a cookie that says which person you are. It must be replaced before real use.
- The app does not use the yard's own tables yet. `supabase/migrations/0001_yard.sql` has them with their access rules, tested with
  PGlite; `src/lib/data/store.ts` is the interface to write on top of them.
- Slabs of one stone share one photograph. A real yard would photograph each slab.
- No emails are sent, and public forms have no rate limit.
- Pieces are rectangles. Curved islands and angled corners need a person.
