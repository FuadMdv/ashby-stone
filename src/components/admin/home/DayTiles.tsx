import { CircleCheck, Hourglass, Layers2, Scissors } from "lucide-react";
import { wholeDollars } from "@/lib/price";
import type { DayFigures } from "@/lib/sales";
import { Tile, Tiles } from "../Tiles";

/** Four figures of the day. Each one opens its page. */
export function DayTiles({ figures }: { figures: DayFigures }) {
  const { wonCents, wonJobs, holds, endToday, cuts, nextCut, freeSlabs, pieces } = figures;
  return (
    <Tiles>
      <Tile isLead href="/admin/quotes" icon={<CircleCheck />} title="Won in 8 weeks" value={wholeDollars(wonCents)}>{wonJobs} jobs</Tile>
      <Tile href="/admin/holds" icon={<Hourglass />} title="Slabs on hold" value={holds}>{endToday ? `${endToday} end today` : "None ends today"}</Tile>
      <Tile href="/admin/cuts" icon={<Scissors />} title="Jobs to cut" value={cuts}>{nextCut ? `Next on ${nextCut}` : "The saw is free"}</Tile>
      <Tile href="/admin/yard" icon={<Layers2 />} title="Free to sell" value={freeSlabs}>of {pieces} pieces</Tile>
    </Tiles>
  );
}
