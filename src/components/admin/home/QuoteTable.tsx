"use client";

import { Search } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { wholeDollars } from "@/lib/price";
import type { QuoteRow } from "@/lib/sales";
import type { QuoteStatus } from "@/lib/types";

const SHOWN = 6;
const FILTERS: { label: string; status?: QuoteStatus }[] = [{ label: "All" }, { label: "Waiting", status: "New" }, { label: "Won", status: "Accepted" }];

function answerOf({ status, waitedDays }: QuoteRow): string {
  if (status === "Accepted") return "Won";
  if (status === "Closed") return "Not won";
  if (waitedDays === 0) return "Came in today";
  return `Waits ${waitedDays} ${waitedDays === 1 ? "day" : "days"}`;
}

/** Who, for what, in which stone, and how much. The whole row opens the quote. */
export function QuoteTable({ title, quotes }: { title: string; quotes: QuoteRow[] }) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<QuoteStatus>();
  const words = search.trim().toLowerCase();
  const found = quotes.filter((quote) => (!status || quote.status === status) && `${quote.customer} ${quote.job} ${quote.stone}`.toLowerCase().includes(words));

  return (
    <section className="card quote-table">
      <header>
        <h2>{title}</h2>
        <label className="search"><Search /><input type="search" placeholder="Customer or stone" aria-label="Find a quote" value={search} onChange={(event) => setSearch(event.target.value)} /></label>
        <div className="segmented" role="group" aria-label="Which quotes">
          {FILTERS.map((filter) => <button key={filter.label} aria-pressed={filter.status === status} onClick={() => setStatus(filter.status)}>{filter.label}</button>)}
        </div>
      </header>
      <table>
        <thead><tr><th>Customer</th><th>Job</th><th>Stone</th><th>Answer</th><th>Price</th></tr></thead>
        <tbody>
          {found.slice(0, SHOWN).map((quote) => (
            <tr key={quote.number}>
              <td><i style={{ backgroundImage: `url("${quote.stonePhoto}")` }} /><Link href={`/admin/quotes/${quote.number}`}>{quote.customer}</Link></td>
              <td>{quote.job}</td>
              <td>{quote.stone}</td>
              <td data-waits={quote.status === "New" || undefined}>{answerOf(quote)}</td>
              <td>{wholeDollars(quote.cents)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {found.length === 0 && <p className="quiet">No quote like this.</p>}
    </section>
  );
}
