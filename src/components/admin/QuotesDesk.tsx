"use client";

import { MessageSquareText } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { wholeDollars } from "@/lib/price";
import type { QuoteRow } from "@/lib/sales";
import { PageHead, Segmented } from "../ui";

type Filter = "all" | QuoteRow["status"];

const FILTERS: { value: Filter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "New", label: "Waiting" },
  { value: "Accepted", label: "Won" },
  { value: "Closed", label: "Not won" },
];
const SUM_WORDS = { New: "waits for an answer", Accepted: "won", Closed: "not won" };
const CARDS_AT_FIRST = 12;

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

  const found = filter === "all" ? quotes : quotes.filter((quote) => quote.status === filter);
  const shown = showsAll ? found : found.slice(0, CARDS_AT_FIRST);
  // Even with all quotes shown, the money to look at is the money that waits.
  const counted = filter === "all" ? "New" : filter;
  const sum = quotes.filter((quote) => quote.status === counted).reduce((total, quote) => total + quote.cents, 0);

  return (
    <>
      <PageHead title="Quotes" note={`${quotes.length} quotes since August`}>
        <Link className="btn" href="/admin/message"><MessageSquareText /> Quote from a message</Link>
      </PageHead>
      <section className="card card-body fill quotes">
        <header>
          <p><strong>{wholeDollars(sum)}</strong> {SUM_WORDS[counted]}</p>
          <Segmented label="Show" value={filter} onChange={setFilter} options={FILTERS} />
        </header>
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
