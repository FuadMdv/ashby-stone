import { CircleDollarSign, Trash2 } from "lucide-react";
import type { CutPlan } from "@/lib/fit";
import { sqft } from "@/lib/inches";
import { priceJob, remnantPrice, wholeDollars } from "@/lib/price";
import type { Piece } from "@/lib/types";
import type { PublicStone } from "@/lib/yard";
import { Facts, type FactRow } from "../ui";
import { Tile, Tiles } from "./Tiles";

type WastePanelProps = {
  plan: CutPlan;
  /** The tightest plan, when the one on screen was changed by hand. */
  best: CutPlan | null;
  pieces: Piece[];
  stone: PublicStone;
  fromRemnant: boolean;
  costSqftCents: number | null;
};

/** What the plan does with the stone, in square feet and in money. */
export function WastePanel({ plan, best, pieces, stone, fromRemnant, costSqftCents }: WastePanelProps) {
  const total = sqft(plan.area.slab);
  const cut = sqft(plan.area.pieces);
  const leftover = sqft(plan.area.remnant);
  // Taken as the rest, so the three figures add up on screen after rounding.
  const waste = Math.round((total - cut - leftover) * 10) / 10;
  const price = priceJob(pieces, stone, fromRemnant);
  const remnants = plan.sheets.flatMap((sheet) => sheet.remnants);
  const worth = remnants.reduce((sum, r) => sum + (remnantPrice(stone, sqft(r.width * r.height)) ?? 0), 0);
  const isLooser = best !== null && best.wastePercent < plan.wastePercent;

  const parts = [
    { name: "Pieces", area: cut, share: plan.area.pieces, kind: "is-cut" },
    { name: "Back to the rack", area: leftover, share: plan.area.remnant, kind: "is-leftover" },
    { name: "Waste", area: waste, share: plan.area.waste, kind: "is-waste" },
  ];

  return (
    <div className="waste">
      <Tiles>
        {price && <Tile isLead icon={<CircleDollarSign />} title="Customer pays" value={wholeDollars(price.totalCents)}>{plan.seams} {plan.seams === 1 ? "seam" : "seams"}</Tile>}
        <Tile icon={<Trash2 />} title="Waste" value={`${plan.wastePercent}%`}>{costSqftCents !== null && `${wholeDollars(waste * costSqftCents)} of stone`}</Tile>
      </Tiles>
      <section className="card card-body">
        <h2>Where the slab goes</h2>
        <p>{isLooser ? <span className="bad">The best plan wastes {best.wastePercent}%.</span> : best ? "As tight as the best plan." : "The tightest plan found."}</p>
        <div className="stone-bar" aria-hidden="true">{parts.map(({ kind, share }) => <i key={kind} className={kind} style={{ width: `${(share / plan.area.slab) * 100}%` }} />)}</div>
        <Facts
          rows={[
            ...parts.map(({ name, area, kind }): FactRow => [<span key={kind} className={`stone-part ${kind}`}>{name}</span>, `${area} sq ft`]),
            ...(worth > 0 ? [["Leftover sells for", wholeDollars(worth)] as FactRow] : []),
          ]}
        />
      </section>
    </div>
  );
}
