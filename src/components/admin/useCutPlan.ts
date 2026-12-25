"use client";

import { useState } from "react";
import { applyMoves, bestSpot, movesOf, snap, type Sheet } from "@/lib/fit";
import { jobPlan } from "@/lib/job-plan";
import type { Job, Move, Piece } from "@/lib/types";
import type { PublicStone } from "@/lib/yard";

type Size = { id: string; widthIn: number; depthIn: number };
type Dragged = { id: string; x: number; y: number; isAllowed: boolean };

/** A joined run is cut as two parts, "A1" and "A2". Its size is still set as one piece, "A". */
export const wholeId = (pieceId: string) => pieceId.slice(0, 1);

/** The plan of one job while someone works on it: slabs, measured sizes, moves by hand, and the piece being dragged. */
export function useCutPlan(job: Job, stone: PublicStone, slabs: Sheet[]) {
  const [lots, setLots] = useState(job.lots);
  const [sizes, setSizes] = useState<Size[]>([]);
  const [moves, setMoves] = useState<Move[] | null>(job.moves);
  const [dragged, setDragged] = useState<Dragged | null>(null);
  const [refusal, setRefusal] = useState<string | null>(null);

  const sheets = lots.map((lot) => slabs.find((slab) => slab.lot === lot)!);
  const { pieces, result, best } = jobPlan(job.pieces, sheets, stone, { sizes, moves });
  // When nothing fits, the drawing keeps the plan as it was sold, and the reason is said in words.
  const plan = result.fits ? result.plan : (best ?? asSold(job, stone, slabs));

  const startOver = () => {
    setMoves(null);
    setRefusal(null);
  };

  return {
    lots, sizes, moves, dragged, pieces, plan, best,
    problem: result.fits ? null : result.reason,
    refusal,
    isChanged: sizes.length > 0 || moves !== job.moves || lots !== job.lots,

    chooseSlab(index: number, lot: string) {
      setLots(lots.map((old, i) => (i === index ? lot : old)));
      startOver();
    },
    resize(piece: Piece, widthIn: number, depthIn: number) {
      setSizes([...sizes.filter((s) => s.id !== piece.id), { id: piece.id, widthIn, depthIn }]);
      startOver();
    },
    /** The plan follows the hand as long as the saw could cut it. Elsewhere the piece shows red and drops back. */
    drag(id: string, x: number, y: number) {
      const sheet = plan.sheets.find((s) => s.placements.some((p) => p.pieceId === id))!;
      const place = sheet.placements.find((p) => p.pieceId === id)!;
      const at = snap({ ...place, x, y }, sheet, sheet.placements.filter((p) => p !== place));
      if (at.x === place.x && at.y === place.y && !dragged) return;
      const next = movesOf(plan).map((move) => (move.pieceId === id ? { ...move, ...at } : move));
      const moved = applyMoves(plan, sheets, next, stone.veined);
      setDragged({ id, ...at, isAllowed: moved.fits });
      setRefusal(moved.fits ? null : moved.reason);
      if (moved.fits) setMoves(next);
    },
    drop() {
      setDragged(null);
    },
    /** Turns a piece or sends it to the other slab, into the tightest place there. */
    place(piece: Piece, target: { lot: string; turned: boolean }) {
      const next = bestSpot(plan, sheets, piece, target, stone.veined);
      if (next) setMoves(next);
      setRefusal(next ? null : "There is no room for it that way.");
    },
    startOver,
  };
}

function asSold(job: Job, stone: PublicStone, slabs: Sheet[]) {
  const sold = jobPlan(job.pieces, slabs.filter((slab) => job.lots.includes(slab.lot)), stone, { sizes: [], moves: null });
  if (!sold.best) throw new Error(`Job ${job.id} was sold on a slab it does not fit.`);
  return sold.best;
}
