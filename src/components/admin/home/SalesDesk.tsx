"use client";

import { X } from "lucide-react";
import { useState } from "react";
import { wholeDollars } from "@/lib/price";
import type { Money, QuoteRow, Week } from "@/lib/sales";
import { MoneyByWeek } from "./MoneyByWeek";
import { QuoteTable } from "./QuoteTable";

type SalesDeskProps = { weeks: Week[]; all: Money; quotes: QuoteRow[] };

/** Money by week, and the quotes. A click on a week turns the sum and the table to that week. */
export function SalesDesk({ weeks, all, quotes }: SalesDeskProps) {
  const [openMonday, setOpenMonday] = useState<string | null>(null);
  const openWeek = weeks.find((week) => week.monday === openMonday);
  const { wonCents, quotedCents } = openWeek ?? all;
  const weekName = openWeek && (openWeek.label === "This week" ? openWeek.label : `Week of ${openWeek.label}`);
  const close = () => setOpenMonday(null);

  return (
    <>
      <section className="card money">
        <header>
          <div>
            <h2>Won and quoted</h2>
            <p>{wholeDollars(wonCents)} won of {wholeDollars(quotedCents)}</p>
          </div>
          {weekName
            ? <button className="btn" onClick={close} aria-label={`${weekName}. Back to ${weeks.length} weeks`}>{weekName} <X /></button>
            : <p className="legend"><i className="is-won" />Won<i className="is-quoted" />Not won yet</p>}
        </header>
        <MoneyByWeek weeks={weeks} openMonday={openMonday} onOpen={setOpenMonday} />
      </section>
      <QuoteTable key={openMonday} title={weekName ?? "Quotes"} quotes={openWeek?.quotes ?? quotes} />
    </>
  );
}
