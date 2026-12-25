"use client";

import { useRef, type KeyboardEvent, type PointerEvent } from "react";
import type { Placement, SheetPlan } from "@/lib/fit";
import { inches, size } from "@/lib/inches";
import { CUTOUT_SIZE } from "@/lib/layout";
import type { Joint, Piece } from "@/lib/types";
import { useWidth } from "./useWidth";

type SlabDrawingProps = {
  sheet: SheetPlan;
  pieces: Piece[];
  /** The stone itself. Without it the drawing is a plain plan: white pieces, hatched waste. */
  photo?: string;
  /** Tallest the slab may be drawn, in pixels. */
  maxHeight?: number;
  /** Leave out for a drawing that is only looked at. */
  editing?: SlabEditing;
};

export type SlabEditing = {
  selectedId: string | null;
  onSelect: (id: string) => void;
  /** Called while a piece is dragged, with its new corner in inches. */
  onDrag: (id: string, x: number, y: number) => void;
  onDrop: () => void;
  /** The piece in the hand, where the hand is, even if it may not stay there. */
  dragged: { id: string; x: number; y: number; isAllowed: boolean } | null;
};

const ARROWS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

const RULER = { left: 34, top: 26 };
const LABEL_HEIGHT = 24;
/** Width of a label in Inter Tight at 14px, close enough to draw its background without measuring. */
const labelWidth = (text: string) =>
  [...text].reduce((width, letter) => width + (letter === " " ? 3.4 : /[a-z]/.test(letter) ? 7.3 : 9), 14);

type Point = { x: number; y: number };

/** A point on the piece, measured along its wall and away from it, as a point on the slab. */
function onSlab(place: Placement, piece: Piece, along: number, out: number): Point {
  return place.turned ? { x: place.x + piece.depthIn - out, y: place.y + along } : { x: place.x + along, y: place.y + out };
}

function jointEnds(joint: Joint, piece: Piece): [Point, Point] {
  if (joint.side === "front") return [{ x: joint.fromIn, y: piece.depthIn }, { x: joint.fromIn + joint.lengthIn, y: piece.depthIn }];
  const along = joint.side === "left" ? 0 : piece.widthIn;
  return [{ x: along, y: 0 }, { x: along, y: piece.depthIn }];
}

function Label({ x, y, text, tone }: { x: number; y: number; text: string; tone?: "accent" }) {
  return (
    <g className="slab-label" data-tone={tone}>
      <rect x={x} y={y} width={labelWidth(text)} height={LABEL_HEIGHT} rx={5} />
      <text x={x + 7} y={y + 17}>{text}</text>
    </g>
  );
}

/** Inch marks along one edge: a short tick every 6 in, a long one with a number every foot or two. */
function Ruler({ length, scale, vertical }: { length: number; scale: number; vertical?: boolean }) {
  const labelEvery = scale * 12 >= 34 ? 12 : 24;
  const marks = Array.from({ length: Math.floor(length / 6) + 1 }, (_, i) => i * 6);
  return (
    <g className="slab-ruler">
      {marks.map((mark) => {
        const at = mark * scale;
        const tick = mark % 12 === 0 ? 7 : 4;
        return (
          <g key={mark}>
            {vertical ? <line x1={-tick} x2={0} y1={at} y2={at} /> : <line x1={at} x2={at} y1={-tick} y2={0} />}
            {mark % labelEvery === 0 && (vertical
              ? <text x={-11} y={at + 5} textAnchor="end">{mark}</text>
              : <text x={at} y={-11} textAnchor={mark === 0 ? "start" : "middle"}>{mark}</text>)}
          </g>
        );
      })}
    </g>
  );
}

/** Fine lines for the parts of a plain plan that are not pieces. */
function Hatching() {
  return (
    <defs>
      {["waste", "leftover"].map((part) => (
        <pattern key={part} id={`hatch-${part}`} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" /><path d="M0 0V6" /></pattern>
      ))}
    </defs>
  );
}

/** The slab to scale: stone shows inside the pieces, fades where it is waste, and the leftover is outlined. */
export function SlabDrawing({ sheet, pieces, photo, maxHeight = 460, editing }: SlabDrawingProps) {
  const { box, width } = useWidth<HTMLDivElement>(760);
  const scale = Math.min((width - RULER.left - 2) / sheet.widthIn, maxHeight / sheet.heightIn);
  const slab = { width: sheet.widthIn * scale, height: sheet.heightIn * scale };
  // Where the hand took hold of the piece, so it does not jump under the pointer.
  const grip = useRef({ x: 0, y: 0 });
  const dragged = editing?.dragged;
  const placements = sheet.placements.map((place) => (place.pieceId === dragged?.id ? { ...place, x: dragged.x, y: dragged.y } : place));

  /** Handlers for one piece: press and drag with a finger or mouse, or use the arrow keys, one inch at a time. */
  const handles = (place: Placement, piece: Piece) =>
    editing && {
      role: "button",
      tabIndex: 0,
      "aria-label": `${piece.label}, ${size(piece.widthIn, piece.depthIn)}`,
      "aria-pressed": editing.selectedId === piece.id,
      onPointerDown: (e: PointerEvent<SVGGElement>) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        grip.current = { x: e.clientX / scale - place.x, y: e.clientY / scale - place.y };
        editing.onSelect(piece.id);
      },
      onPointerMove: (e: PointerEvent<SVGGElement>) => {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) editing.onDrag(piece.id, e.clientX / scale - grip.current.x, e.clientY / scale - grip.current.y);
      },
      onPointerUp: editing.onDrop,
      onPointerCancel: editing.onDrop,
      onKeyDown: (e: KeyboardEvent) => {
        const step = ARROWS[e.key];
        if (e.key === "Enter" || e.key === " ") editing.onSelect(piece.id);
        if (!step) return;
        e.preventDefault();
        editing.onSelect(piece.id);
        editing.onDrag(piece.id, place.x + step[0], place.y + step[1]);
        editing.onDrop();
      },
    };

  const outline = (r: { x: number; y: number; width: number; height: number }) => `M${r.x * scale} ${r.y * scale}h${r.width * scale}v${r.height * scale}h${-r.width * scale}z`;
  const faded = `M0 0h${slab.width}v${slab.height}h${-slab.width}z${placements.map(outline).join("")}`;

  return (
    <div className="slab" data-plain={!photo || undefined} data-editing={editing ? true : undefined} ref={box}>
      <svg
        width={slab.width + RULER.left + 2}
        height={slab.height + RULER.top + 2}
        role="img"
        aria-label={`Lot ${sheet.lot}, ${size(sheet.widthIn, sheet.heightIn)}, with ${sheet.placements.length} pieces`}
      >
        <g transform={`translate(${RULER.left} ${RULER.top})`}>
          <Ruler length={sheet.widthIn} scale={scale} />
          <Ruler length={sheet.heightIn} scale={scale} vertical />
          {photo ? <image href={photo} width={slab.width} height={slab.height} preserveAspectRatio="xMidYMid slice" /> : <Hatching />}
          <path className="slab-faded" d={faded} fillRule="evenodd" />
          <rect className="slab-edge" width={slab.width} height={slab.height} />

          {sheet.remnants.map((rest) => {
            const words = [`New remnant ${size(rest.width, rest.height)}`, size(rest.width, rest.height)];
            const text = words.find((word) => labelWidth(word) + 16 <= rest.width * scale);
            return (
              <g key={`${rest.x}-${rest.y}`}>
                <path className="slab-remnant" d={outline(rest)} />
                {text && <Label x={rest.x * scale + 8} y={rest.y * scale + 8} text={text} tone="accent" />}
              </g>
            );
          })}

          {placements.map((place) => {
            const piece = pieces.find((p) => p.id === place.pieceId)!;
            const box = { width: place.width * scale, height: place.height * scale };
            const full = `${piece.id} ${inches(piece.widthIn)} × ${inches(piece.depthIn)}`;
            const inset = Math.min(8, (box.height - LABEL_HEIGHT) / 2);
            const corner = { x: place.x * scale + Math.min(8, box.width / 8), y: place.y * scale + inset };
            const openings = piece.cutouts.map(({ kind, atIn }) => {
              const { width, depth } = CUTOUT_SIZE[kind];
              const a = onSlab(place, piece, atIn - width / 2, (piece.depthIn - depth) / 2);
              const b = onSlab(place, piece, atIn + width / 2, (piece.depthIn + depth) / 2);
              return { kind, x: Math.min(a.x, b.x) * scale, y: Math.min(a.y, b.y) * scale, width: Math.abs(a.x - b.x) * scale, height: Math.abs(a.y - b.y) * scale };
            });
            // The size goes in the corner, or else between the last opening and the end. On a small drawing only the letter is left.
            const end = place.x * scale + box.width;
            const lastOpening = Math.max(...openings.map((opening) => opening.x + opening.width));
            const isClear = ({ x, y, text }: { x: number; y: number; text: string }) =>
              x + labelWidth(text) <= end && openings.every((o) => x + labelWidth(text) <= o.x || x >= o.x + o.width || y + LABEL_HEIGHT <= o.y);
            const letterOnly = { ...corner, text: piece.id };
            const label = [{ ...corner, text: full }, { x: (lastOpening + end - labelWidth(full)) / 2, y: corner.y, text: full }].find(isClear) ?? letterOnly;
            return (
              <g
                key={place.pieceId}
                className="slab-piece"
                data-selected={editing?.selectedId === place.pieceId || undefined}
                data-refused={(dragged?.id === place.pieceId && !dragged.isAllowed) || undefined}
                {...handles(place, piece)}
              >
                <path className="slab-cut" d={outline(place)} />
                <path className="slab-outline" d={outline(place)} />
                {openings.map(({ kind, ...opening }, i) => (
                  <g className="slab-cutout" key={i}>
                    <rect {...opening} rx={kind === "sink" ? 5 : 1} />
                    {opening.width > 70 && opening.height > 24 && (
                      <text x={opening.x + opening.width / 2} y={opening.y + opening.height / 2 + 5} textAnchor="middle">{kind === "sink" ? "Sink" : "Cooktop"}</text>
                    )}
                  </g>
                ))}
                {piece.joints.map((joint) => {
                  const [from, to] = jointEnds(joint, piece).map((p) => onSlab(place, piece, p.x, p.y));
                  const words = `Seam ${joint.seam}`;
                  // Inside the piece, by the lower end of the seam, clear of the size label at the top.
                  const right = Math.max(from.x, to.x) * scale;
                  const left = Math.min(from.x, to.x) * scale;
                  const isLeftEnd = left <= place.x * scale + 1;
                  const x = isLeftEnd ? left + 8 : right - labelWidth(words) - 8;
                  const y = Math.max(from.y, to.y) * scale - LABEL_HEIGHT - 8;
                  const hasRoom = box.height >= 2 * LABEL_HEIGHT + 24 && box.width >= labelWidth(words) + 16;
                  return (
                    <g key={`${joint.seam}-${joint.side}`}>
                      <line className="slab-seam" x1={from.x * scale} y1={from.y * scale} x2={to.x * scale} y2={to.y * scale} />
                      {hasRoom && <Label x={x} y={y} text={words} tone="accent" />}
                    </g>
                  );
                })}
                {box.height >= 16 && <Label {...label} />}
              </g>
            );
          })}
        </g>
      </svg>
    </div>
  );
}
