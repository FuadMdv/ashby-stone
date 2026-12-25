import { Bath, CookingPot, Layers } from "lucide-react";
import Link from "next/link";
import { wholeDollars } from "@/lib/price";
import type { QuoteRow } from "@/lib/sales";

function answerOf({ status, waitedDays }: QuoteRow): string {
  if (status === "Accepted") return "won";
  if (status === "Closed") return "not won";
  if (waitedDays === 0) return "came in today";
  return waitedDays === 1 ? "1 day" : `${waitedDays} days`;
}

/** A kitchen, a vanity, or a single top. */
function JobIcon({ job }: { job: string }) {
  if (job === "Kitchen") return <CookingPot aria-hidden="true" />;
  return job === "Vanity" ? <Bath aria-hidden="true" /> : <Layers aria-hidden="true" />;
}

/** Who, for what, and how much. The whole row opens the quote. */
export function QuoteList({ quotes }: { quotes: QuoteRow[] }) {
  if (quotes.length === 0) return <p className="quiet">Every customer has an answer.</p>;
  return (
    <ul>
      {quotes.map((quote) => (
        <li key={quote.number}>
          <Link href={`/admin/quotes/${quote.number}`}>{quote.customer}</Link>
          <strong>{wholeDollars(quote.cents)}</strong>
          <small><JobIcon job={quote.job} />{quote.job}, {answerOf(quote)}</small>
        </li>
      ))}
    </ul>
  );
}
