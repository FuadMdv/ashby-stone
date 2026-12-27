import { MessageSquareText } from "lucide-react";
import Link from "next/link";
import { wholeDollars } from "@/lib/price";
import type { QuoteRow } from "@/lib/sales";

const SHOWN = 3;

/** The sum of the quotes without an answer, and the largest of them on their stones. */
export function WaitingMoney({ cents, quotes }: { cents: number; quotes: QuoteRow[] }) {
  return (
    <section className="card waiting">
      <h2>Waiting for an answer</h2>
      <p><strong>{wholeDollars(cents)}</strong> in {quotes.length} {quotes.length === 1 ? "quote" : "quotes"}</p>
      <div className="actions">
        <Link className="btn btn-primary" href="/admin/message"><MessageSquareText /> New quote</Link>
        <Link className="btn" href="/admin/quotes">All quotes</Link>
      </div>
      <ul>
        {quotes.slice(0, SHOWN).map((quote) => (
          <li key={quote.number}>
            <Link href={`/admin/quotes/${quote.number}`}>
              <i style={{ backgroundImage: `url("${quote.stonePhoto}")` }} />
              <small>{quote.customer}</small>
              <b>{wholeDollars(quote.cents)}</b>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
