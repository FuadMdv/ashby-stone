"use client";

import { useRef, useState, type CSSProperties } from "react";
import { wholeDollars } from "@/lib/price";
import type { SlabRow } from "@/lib/yard";
import { PageHead, Segmented } from "../ui";
import { SlabDetails } from "./SlabDetails";

/** `swatch` is the color of these slabs on the racks. Old remnants have none: they can be free or held. */
const FILTERS = {
  all: { label: "All", swatch: null, shows: () => true },
  free: { label: "Free to sell", swatch: "is-free", shows: (slab: SlabRow) => slab.status.state === "free" },
  held: { label: "On hold", swatch: "is-held", shows: (slab: SlabRow) => slab.hold !== null },
  act: { label: "Ends today", swatch: "is-act", shows: (slab: SlabRow) => slab.status.state === "act" },
  booked: { label: "To cut", swatch: "is-booked", shows: (slab: SlabRow) => slab.status.state === "booked" },
  old: { label: "Old remnants", swatch: null, shows: (slab: SlabRow) => slab.isOld },
};
type Filter = keyof typeof FILTERS;

/** The longest slab a rack takes, in inches. Every column is drawn to this scale. */
const RACK_LENGTH = 130;
/** On a rack with more slabs than this, every second lot number is left out. */
const LOTS_NAMED = 12;

type RackProps = { name: string; slabs: SlabRow[]; filter: Filter; selected: string; onSelect: (lot: string) => void };

function Rack({ name, slabs, filter, selected, onSelect }: RackProps) {
  return (
    <section className="rack" data-crowded={slabs.length > LOTS_NAMED || undefined}>
      <h2>Rack {name}<small>{slabs.every((slab) => slab.isRemnant) ? "Remnants" : `${slabs.length} slabs`}</small></h2>
      <div>
        {slabs.map((slab) => (
          <button
            key={slab.lot}
            type="button"
            aria-label={`${slab.lot}, ${slab.stone.name}, ${slab.status.word}`}
            aria-pressed={slab.lot === selected}
            data-dim={!FILTERS[filter].shows(slab) || undefined}
            onClick={() => onSelect(slab.lot)}
          >
            <i style={{ "--length": slab.widthIn / RACK_LENGTH, backgroundImage: `url(${slab.stone.photo})` } as CSSProperties}><u className={`is-${slab.status.state}`} /></i>
            <span>{slab.lot.replace("R-", "")}</span>
          </button>
        ))}
      </div>
    </section>
  );
}

/** All racks at once, every slab with its own stone, as tall as the slab is long. The strip at its foot says whether it is free. The chosen one is told in full below. */
export function YardDesk({ slabs, canHold }: { slabs: SlabRow[]; canHold: boolean }) {
  const old = slabs.filter((slab) => slab.isOld);
  const tiedUp = old.reduce((sum, slab) => sum + (slab.costCents ?? 0), 0);

  const [selectedLot, setSelectedLot] = useState(() => (slabs.find((slab) => slab.status.state === "act") ?? slabs[0]).lot);
  const [filter, setFilter] = useState<Filter>("all");
  const details = useRef<HTMLDivElement>(null);
  const selected = slabs.find((slab) => slab.lot === selectedLot) ?? slabs[0];
  const racks = [...new Set(slabs.map((slab) => slab.rack))].sort();

  /** On a phone the details may be far below the rack. */
  const select = (lot: string) => {
    setSelectedLot(lot);
    details.current?.scrollIntoView({ block: "nearest" });
  };

  return (
    <>
      <PageHead
        title="Yard"
        note={`${slabs.length} pieces on the racks. ${tiedUp > 0 ? `${wholeDollars(tiedUp)} is tied up in ${old.length} old remnants.` : `${old.length} remnants are older than 90 days.`}`}
      />
      <div className="yard">
        <section className="card card-body">
          <Segmented
            label="Show"
            value={filter}
            onChange={setFilter}
            options={Object.entries(FILTERS).map(([value, { label, swatch }]) => ({ value: value as Filter, label: <>{swatch && <i className={swatch} />}{label}</> }))}
          />
          <div className="racks">
            {racks.map((name) => (
              <Rack key={name} name={name} slabs={slabs.filter((slab) => slab.rack === name)} filter={filter} selected={selected.lot} onSelect={select} />
            ))}
          </div>
        </section>
        <div ref={details}><SlabDetails key={selected.lot} slab={selected} canHold={canHold} /></div>
      </div>
    </>
  );
}
