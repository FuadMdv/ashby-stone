# Decisions

**The slab is the interface.** The cut plan shows the photograph inside the pieces and fades it elsewhere. The yard manager
sees which veins the customer gets, and waste is visible before it is a number.

**The visitor starts with a kitchen, not with a form.** The first screen already shows a counter with a price. It is put
together from the pieces of the real cut plan, so the veins at the corner break exactly where they would in the house.

**A moved piece must still be cuttable.** While dragging, the plan follows the hand only through positions the saw can
cut. Elsewhere the piece turns red, the reason appears in words, and it drops back to the last good place.

**Leftovers have a smallest size.** 36 by 25 inches, enough for a small vanity. Anything less is counted as waste, so
the waste figure is not flattered by strips nobody will buy.

**Remnants never get a hidden seam.** A long run may be joined on a full slab, because the customer sees the seam in the
drawing and the price. A remnant is sold as one piece that fits or it is not offered.

**A remnant is only called cheaper when it is.** The program prices both and shows the saving from the two real totals.

**Quotes keep their price.** The lines are stored with the quote. A new price list does not rewrite old quotes.

**Holds end at the end of a day.** Three days, then extensions up to ten in all. A hold that would end on a Sunday runs
to Monday, because the yard is closed. The database itself refuses two holds on one slab for the same day.

**Cost never leaves the server for sales.** Rows for sales are built without the field. In Postgres cost has its own
table, so a careless `select *` cannot leak it.

**Reads are server components, writes and live search are API routes.** Every write checks the role, then the body with Zod, then the
rule again, in one wrapper (`src/lib/http.ts`).

**Left out of the first plan.** Booking a showroom visit, zooming into the photograph and "how many kitchens a slab
covers". The first is a calendar any shop already has, the others did not help anyone choose.
