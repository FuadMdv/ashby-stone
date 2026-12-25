import { inches } from "@/lib/inches";
import type { SlabRow } from "@/lib/yard";

const PIXELS_PER_INCH = 1.15;

type SlabRowToScaleProps = { slabs: SlabRow[]; openLot?: string; onOpen: (lot: string) => void };

/** Slabs and remnants of one stone side by side, all at the same scale. Those already promised are pale. */
export function SlabRowToScale({ slabs, openLot, onOpen }: SlabRowToScaleProps) {
  return (
    <div className="to-scale">
      {slabs.map((slab) => (
        <button key={slab.lot} type="button" aria-pressed={slab.lot === openLot} data-taken={slab.status.state !== "free" || undefined} onClick={() => onOpen(slab.lot)}>
          <i style={{ width: slab.widthIn * PIXELS_PER_INCH, height: slab.heightIn * PIXELS_PER_INCH, backgroundImage: `url(${slab.stone.photo})` }} />
          <span>{inches(slab.widthIn)} × {inches(slab.heightIn)}</span>
        </button>
      ))}
    </div>
  );
}
