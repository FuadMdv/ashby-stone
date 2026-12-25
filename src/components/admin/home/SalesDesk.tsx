"use client";

import { ChartColumn, Clock, X } from "lucide-react";
import { useState } from "react";
import { wholeDollars } from "@/lib/price";
import type { Money, QuoteRow, Week } from "@/lib/sales";
import { MoneyByWeek } from "./MoneyByWeek";
import { QuoteList } from "./QuoteList";

type SalesDeskProps = { weeks: Week[]; all: Money; waiting: QuoteRow[] };

/** Money by week next to the quotes that wait. A click on a week turns the sum and the list to that week. */
export function SalesDesk({ weeks, all, waiting }: SalesDeskProps) {
  const [openMonday, setOpenMonday] = useState<string | null>(null);
  const openWeek = weeks.find((week) => week.monday === openMonday);
  const { wonCents, quotedCents } = openWeek ?? all;
  const weekName = openWeek && (openWeek.label === "This week" ? openWeek.label : `Week of ${openWeek.label}`);

  return (
    <div className="desk">
      <section className="card money">
        <header>
          <h2><ChartColumn />Won {weekName ? weekName.replace("Week", "in the week").replace("This", "this") : `in ${weeks.length} weeks`}</h2>
          <p className="legend"><i className="is-won" />Won<i className="is-quoted" />Quoted, not won</p>
        </header>
        <p className="money-sum"><strong>{wholeDollars(wonCents)}</strong> of {wholeDollars(quotedCents)} quoted</p>
        <MoneyByWeek weeks={weeks} openMonday={openMonday} onOpen={setOpenMonday} />
      </section>
      <section className="card waiting">
        <header>
          <h2><Clock />{weekName ?? "Waiting for an answer"}</h2>
          {openWeek && <button className="btn" aria-label="Back to waiting quotes" onClick={() => setOpenMonday(null)}><X /></button>}
        </header>
        <QuoteList quotes={openWeek?.quotes ?? waiting} />
      </section>
    </div>
  );
}
