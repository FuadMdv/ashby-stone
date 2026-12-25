import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { QuotePaper } from "@/components/admin/QuotePaper";
import { QuotesDesk } from "@/components/admin/QuotesDesk";
import { PageHead } from "@/components/ui";
import { jobPlan } from "@/lib/job-plan";
import { can } from "@/lib/roles";
import { quoteRows } from "@/lib/sales";
import { currentRole } from "@/lib/session";
import { findSlab, loadYard, publicStone, stoneOf } from "@/lib/yard";
import "../quotes.css";

export const metadata: Metadata = { title: "Quotes" };

/** The plain address is the list. With a number it is that one quote. */
export default async function QuotesPage({ params }: { params: Promise<{ number?: string[] }> }) {
  const [{ number }, role] = await Promise.all([params, currentRole()]);
  if (!can(role, "manage-quotes")) {
    return <PageHead title="Quotes" note="Quotes and customers' addresses are with sales. What the yard has to cut is in the cut plan." />;
  }

  const yard = await loadYard();
  if (!number) return <QuotesDesk quotes={quoteRows(yard)} />;

  const quote = yard.quotes.find((q) => q.number === number[0]);
  if (!quote) notFound();
  const slabs = quote.lots.map((lot) => findSlab(yard, lot)!);
  const stone = stoneOf(yard, slabs[0]);

  return (
    <QuotePaper
      key={`${quote.number}-${quote.status}`}
      quote={quote}
      stone={publicStone(stone)}
      plan={jobPlan(quote.pieces, slabs, stone, { sizes: [], moves: null }).best}
      jobId={yard.jobs.find((job) => job.quoteNumber === quote.number)?.id ?? null}
    />
  );
}
