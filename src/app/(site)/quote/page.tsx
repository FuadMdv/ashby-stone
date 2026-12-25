import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { QuoteForm } from "@/components/site/QuoteForm";
import { addDays, isSunday, shortDay, TODAY } from "@/lib/clock";
import { counterFromQuery, counterToQuery } from "@/lib/draft-counter";
import { layoutPieces } from "@/lib/layout";
import { offerOnLot } from "@/lib/match";
import { loadYard } from "@/lib/yard";

export const metadata: Metadata = { title: "Request a quote" };

const DAYS_AHEAD = 14;

export default async function QuotePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const query = await searchParams;
  const counter = counterFromQuery(query);
  const offer = typeof query.lot === "string" ? offerOnLot(await loadYard(), query.lot, layoutPieces([counter])) : null;
  // A quote starts from a stone that fits. Without one, choosing it is the next step.
  if (!offer?.plan || !offer.price) redirect(`/find?${counterToQuery(counter)}`);

  const days = Array.from({ length: DAYS_AHEAD }, (_, i) => addDays(TODAY, i + 1)).filter((day) => !isSunday(day));
  return <QuoteForm offer={{ ...offer, plan: offer.plan, price: offer.price }} counter={counter} days={days.map((value) => ({ value, label: shortDay(value) }))} />;
}
