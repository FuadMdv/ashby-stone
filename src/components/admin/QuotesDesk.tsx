"use client";

import { CircleCheck, CircleX, FileText, Hourglass, MessageSquareText } from "lucide-react";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { wholeDollars } from "@/lib/price";
import type { QuoteRow } from "@/lib/sales";
import { PageHead } from "../ui";
import { Tile, Tiles } from "./Tiles";

type Filter = "all" | QuoteRow["status"];

const FILTERS: { value: Filter; title: string; icon: ReactNode }[] = [
  { value: "all", title: "All quotes", icon: <FileText /> },
  { value: "New", title: "Waiting for an answer", icon: <Hourglass /> },
  { value: "Accepted", title: "Won", icon: <CircleCheck /> },
  { value: "Closed", title: "Not won", icon: <CircleX /> },
];
const CARDS_AT_FIRST = 8;

function answerOf({ status, waitedDays }: QuoteRow): string {
  if (status === "Accepted") return "Won";
  if (status === "Closed") return "Not won";
  if (waitedDays === 0) return "Came in today";
  return waitedDays === 1 ? "Waits 1 day" : `Waits ${waitedDays} days`;
}

/** Every quote of the shop. Each lies on its own stone. The ones that wait are on top; a click opens the quote. */
export function QuotesDesk({ quotes }: { quotes: QuoteRow[] }) {
  const [filter, setFilter] = useState<Filter>("all");
  const [showsAll, setShowsAll] = useState(false);

  const only = (kind: Filter) => (kind === "all" ? quotes : quotes.filter((quote) => quote.status === kind));
  const found = only(filter);
  const shown = showsAll ? found : found.slice(0, CARDS_AT_FIRST);

  return (
    <>
      <PageHead title="Quotes" note={`${quotes.length} quotes since August`}>
        <Link className="btn" href="/admin/message"><MessageSquareText /> Quote from a message</Link>
      </PageHead>
      <Tiles isRow>
        {FILTERS.map(({ value, title, icon }) => (
          <Tile key={value} icon={icon} title={title} isLead={value === filter} onClick={() => setFilter(value)} value={wholeDollars(only(value).reduce((total, quote) => total + quote.cents, 0))}>
            {only(value).length} quotes
          </Tile>
        ))}
      </Tiles>
      <section className="quotes">
        <ul>
          {shown.map((quote) => (
            <li key={quote.number}>
              <Link href={`/admin/quotes/${quote.number}`}>
                <i style={{ backgroundImage: `url(${quote.stonePhoto})` }} />
                <b>{quote.customer}</b><strong>{wholeDollars(quote.cents)}</strong>
                <span>{quote.job}, {quote.stone}</span>
                <small data-waits={quote.status === "New" || undefined}>{answerOf(quote)}</small><small>{quote.writtenOn}</small>
              </Link>
            </li>
          ))}
        </ul>
        {found.length === 0 && <p className="quiet">No quotes here.</p>}
        {shown.length < found.length && <button className="btn" onClick={() => setShowsAll(true)}>Show {found.length - shown.length} more</button>}
      </section>
    </>
  );
}
