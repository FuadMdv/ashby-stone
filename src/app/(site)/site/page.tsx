import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { SlabDrawing } from "@/components/SlabDrawing";
import { TryStone } from "@/components/site/TryStone";
import { counterFromQuery, counterToQuery, standardCounter } from "@/lib/draft-counter";
import { layoutPieces } from "@/lib/layout";
import { matchStones, offerOnLot, type MatchResult } from "@/lib/match";
import { wholeDollars } from "@/lib/price";
import { loadYard } from "@/lib/yard";

const FIRST_KITCHEN = { ...standardCounter("l"), cooktops: 1 };

/** The remnant that saves the most against a full slab of the same stone. */
function bestBargain({ matches }: MatchResult) {
  const cheaper = matches.flatMap(({ best, fullSlabCents }) => (fullSlabCents === null ? [] : [{ lot: best.lots[0], fullSlabCents, saving: fullSlabCents - best.totalCents }]));
  return cheaper.sort((a, b) => b.saving - a.saving).at(0);
}

export default async function HomePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [query, yard] = await Promise.all([searchParams, loadYard()]);
  const counter = query.shape ? counterFromQuery(query) : FIRST_KITCHEN;

  const vanity = standardCounter("vanity");
  const vanityPieces = layoutPieces([vanity]);
  const bargain = bestBargain(matchStones(yard, vanityPieces));
  const remnant = bargain && offerOnLot(yard, bargain.lot, vanityPieces);

  return (
    <>
      <TryStone initialCounter={counter} initialResult={matchStones(yard, layoutPieces([counter]))} />

      {bargain && remnant?.plan && remnant.price && (
        <section className="remnant" id="remnants">
          <SlabDrawing sheet={{ ...remnant.plan.sheets[0], remnants: [] }} pieces={remnant.plan.pieces} photo={remnant.stone.largePhoto} />
          <div>
            <h2>A vanity from a leftover, {wholeDollars(remnant.price.totalCents)}</h2>
            <p>From a full slab of {remnant.stone.name} it would be {wholeDollars(bargain.fullSlabCents)}.</p>
            <Link className="btn btn-large" href={`/find?${counterToQuery(vanity)}&remnants=1`}>All remnants <ArrowRight /></Link>
          </div>
        </section>
      )}
    </>
  );
}
