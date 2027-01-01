"use client";

import { CalendarDays, CircleDollarSign, Layers2, Plus, Search, Wallet } from "lucide-react";
import { useState } from "react";
import { dollars, wholeDollars } from "@/lib/price";
import type { PublicStone, SlabRow } from "@/lib/yard";
import { PageHead } from "../ui";
import { AddSlab } from "./AddSlab";
import { SlabRowToScale } from "./SlabRowToScale";
import { Tile, Tiles } from "./Tiles";

/** Stones in a row on top; below, one slab of the open stone at large, with its other slabs and remnants under it. */
export function SlabsDesk({ slabs, allStones, canAdd }: { slabs: SlabRow[]; allStones: PublicStone[]; canAdd: boolean }) {
  const stones = [...new Map(slabs.map((slab) => [slab.stone.id, slab.stone])).values()];
  const [stoneId, setStoneId] = useState(stones.at(0)?.id);
  const [lot, setLot] = useState("");
  const [search, setSearch] = useState("");
  const [isAdding, setIsAdding] = useState(false);

  const words = search.trim().toLowerCase();
  const isFound = (stone: PublicStone) =>
    `${stone.name} ${stone.kind} ${stone.color}`.toLowerCase().includes(words) || slabs.some((slab) => slab.stone.id === stone.id && slab.lot.toLowerCase().includes(words));
  const found = stones.filter(isFound);
  const stone = found.find((s) => s.id === stoneId) ?? found.at(0);
  const onRack = slabs.filter((slab) => slab.stone.id === stone?.id && slab.status.state !== "gone");
  // A lot typed into the search opens that very slab.
  const slab = onRack.find((s) => s.lot === lot) ?? onRack.find((s) => words && s.lot.toLowerCase().includes(words)) ?? onRack[0];
  const longest = Math.max(...slabs.map((s) => s.widthIn));
  const piecesOf = (s: PublicStone) => slabs.filter((slab) => slab.stone.id === s.id && slab.status.state !== "gone").length;

  return (
    <>
      <PageHead title="Slabs" note={`${stones.length} stones, ${slabs.filter((s) => s.status.state !== "gone").length} pieces on the racks`}>
        <label className="search"><Search /><input placeholder="Stone, color or lot" value={search} onChange={(e) => setSearch(e.target.value)} /></label>
        {canAdd && <button className="btn btn-primary" onClick={() => setIsAdding(true)}><Plus /> Add a slab</button>}
      </PageHead>

      <div className="slabs-desk">
        <ul className="tray stone-list">
          {found.map((s) => (
            <li key={s.id}>
              <button type="button" aria-pressed={s.id === stone?.id} onClick={() => setStoneId(s.id)}>
                <i style={{ backgroundImage: `url(${s.photo})` }} />
                <b>{s.name}</b>
                <small>{piecesOf(s)} pieces</small>
              </button>
            </li>
          ))}
          {found.length === 0 && <li className="quiet">{words ? `Nothing matches “${search}”.` : "The racks are empty."}</li>}
        </ul>

        {stone && (
          <div className="stone-open">
            <section className="tray stone-sheet">
              <header>
                <h2>{stone.name}</h2>
                <p>{stone.kind}, {stone.finish.toLowerCase()}, {stone.thicknessCm} cm</p>
              </header>
              <div className="slab-photo">
                {slab && <i style={{ width: `${(slab.widthIn / longest) * 100}%`, aspectRatio: slab.widthIn / slab.heightIn, backgroundImage: `url(${stone.photo})` }} />}
              </div>
              <SlabRowToScale slabs={onRack} openLot={slab?.lot} onOpen={setLot} />
            </section>
            <Tiles>
              <Tile isLead icon={<CircleDollarSign />} title="We sell it for" value={dollars(stone.priceSqftCents)}>per sq ft</Tile>
              {slab && (
                <>
                  <Tile icon={<Layers2 />} title={`Lot ${slab.lot}`} value={`Rack ${slab.rack}`}><span className={slab.status.state === "act" ? "bad" : undefined}>{slab.status.word}</span></Tile>
                  <Tile icon={<CalendarDays />} title="In the yard" value={slab.daysHere}><span className={slab.isOld ? "bad" : undefined}>{slab.isOld ? "days, too long" : "days"}</span></Tile>
                  {slab.costCents !== undefined && <Tile icon={<Wallet />} title="We paid" value={wholeDollars(slab.costCents)}>for the slab</Tile>}
                </>
              )}
            </Tiles>
          </div>
        )}
      </div>
      {isAdding && <AddSlab stones={allStones} onClose={() => setIsAdding(false)} />}
    </>
  );
}
