import Image from "next/image";
import Link from "next/link";
import { wholeDollars } from "@/lib/price";
import type { QuoteRow } from "@/lib/sales";

function answerOf({ status, waitedDays }: QuoteRow): string {
  if (status === "Accepted") return "Won";
  if (status === "Closed") return "Not won";
  if (waitedDays === 0) return "Came in today";
  return `Waits ${waitedDays} ${waitedDays === 1 ? "day" : "days"}`;
}

/** Who, for what, in which stone, and how much. The whole row opens the quote. */
export function QuoteList({ quotes }: { quotes: QuoteRow[] }) {
  if (quotes.length === 0) return <p className="quiet">Every customer has an answer.</p>;
  return (
    <ul>
      {quotes.map((quote) => (
        <li key={quote.number}>
          <Image src={quote.stonePhoto} alt={quote.stone} width={72} height={56} unoptimized />
          <Link href={`/admin/quotes/${quote.number}`}>{quote.customer}</Link>
          <strong>{wholeDollars(quote.cents)}</strong>
          <small>{quote.job} in {quote.stone}<br />{answerOf(quote)}</small>
        </li>
      ))}
    </ul>
  );
}
