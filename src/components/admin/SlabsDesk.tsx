"use client";

import { Plus, Search } from "lucide-react";
import { useState } from "react";
import { dollars, wholeDollars } from "@/lib/price";
import type { PublicStone, SlabRow } from "@/lib/yard";
import { PageHead } from "../ui";
import { AddSlab } from "./AddSlab";
import { SlabRowToScale } from "./SlabRowToScale";

/** Stones in a row on top; below, one slab of the open stone at large, with its other slabs and remnants under it. */
export function SlabsDesk({ slabs, canAdd }: { slabs: SlabRow[]; canAdd: boolean }) {
  const stones = [...new Map(slabs.map((slab) => [slab.stone.id, slab.stone])).values()];
  const [stoneId, setStoneId] = useState(stones[0].id);
  const [lot, setLot] = useState("");
  const [search, setSearch] = useState("");
  const [isAdding, setIsAdding] = useState(false);

  const words = search.trim().toLowerCase();
  const isFound = (stone: PublicStone) =>
    `${stone.name} ${stone.kind} ${stone.color}`.toLowerCase().includes(words) || slabs.some((slab) => slab.stone.id === stone.id && slab.lot.toLowerCase().includes(words));
  const found = stones.filter(isFound);
  const stone = found.find((s) => s.id === stoneId) ?? found[0];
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
        <ul className="stone-list">
          {found.map((s) => (
            <li key={s.id}>
              <button type="button" aria-pressed={s.id === stone?.id} onClick={() => setStoneId(s.id)}>
                <i style={{ backgroundImage: `url(${s.photo})` }} />
                <b>{s.name}</b>
                <small>{piecesOf(s)} pieces</small>
              </button>
            </li>
          ))}
          {found.length === 0 && <li className="quiet">Nothing matches “{search}”.</li>}
        </ul>

        {stone && (
          <section className="card card-body stone-open">
            <div className="slab-photo">
              {slab && <i style={{ width: `${(slab.widthIn / longest) * 100}%`, aspectRatio: slab.widthIn / slab.heightIn, backgroundImage: `url(${stone.photo})` }} />}
            </div>
            <div className="slab-facts">
              <h2>{stone.name}</h2>
              <p>{stone.kind}, {stone.finish.toLowerCase()}, {stone.thicknessCm} cm</p>
              <p className="slab-price"><strong>{dollars(stone.priceSqftCents)}</strong> per sq ft</p>
              {slab && (
                <dl>
                  <div><dt>Lot</dt><dd>{slab.lot}</dd></div>
                  <div><dt>Status</dt><dd className={slab.status.state === "act" ? "bad" : undefined}>{slab.status.word}</dd></div>
                  <div><dt>Rack</dt><dd>{slab.rack}</dd></div>
                  <div><dt>Here</dt><dd className={slab.isOld ? "bad" : undefined}>{slab.daysHere} days</dd></div>
                  {slab.costCents !== undefined && <div><dt>We paid</dt><dd>{wholeDollars(slab.costCents)}</dd></div>}
                </dl>
              )}
            </div>
            <SlabRowToScale slabs={onRack} openLot={slab?.lot} onOpen={setLot} />
          </section>
        )}
      </div>
      {isAdding && <AddSlab stones={stones} onClose={() => setIsAdding(false)} />}
    </>
  );
}
