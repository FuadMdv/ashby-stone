import type { SheetPlan } from "@/lib/fit";

type SlabThumbProps = {
  sheet: SheetPlan;
  photo: string;
  /** The largest slab it is shown beside, in inches, so that all of them are drawn to one scale. */
  frame: { widthIn: number; heightIn: number };
};

/** A slab with the customer's pieces, small and without words. The full drawing is on the slab's own page. */
export function SlabThumb({ sheet, photo, frame }: SlabThumbProps) {
  const { widthIn, heightIn, placements } = sheet;
  const holes = placements.map((p) => `M${p.x} ${p.y}h${p.width}v${p.height}h${-p.width}z`).join("");
  return (
    <svg className="slab-thumb" viewBox={`0 ${heightIn - frame.heightIn} ${frame.widthIn} ${frame.heightIn}`} role="img" aria-label={`Your pieces on lot ${sheet.lot}`}>
      <image href={photo} width={widthIn} height={heightIn} preserveAspectRatio="xMidYMid slice" />
      <path className="slab-faded" fillRule="evenodd" d={`M0 0h${widthIn}v${heightIn}h${-widthIn}z${holes}`} />
      <path className="slab-thumb-cut" d={holes} />
      <path className="slab-thumb-pieces" d={holes} />
      <rect className="slab-thumb-edge" width={widthIn} height={heightIn} />
    </svg>
  );
}
