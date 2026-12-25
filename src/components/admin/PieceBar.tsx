"use client";

import { ArrowRightLeft, RotateCw } from "lucide-react";
import { useState } from "react";
import { LIMITS } from "@/lib/layout";
import type { Piece } from "@/lib/types";
import { wholeId, type useCutPlan } from "./useCutPlan";

type PieceBarProps = {
  piece: Piece;
  cut: ReturnType<typeof useCutPlan>;
  canEdit: boolean;
  isVeined: boolean;
  /** Called with the lot a piece was sent to, so the drawing can follow it. */
  onSend: (lot: string) => void;
};

/** The selected piece, under the drawing: its measured size, and what can be done with it on the slab. */
export function PieceBar({ piece, cut, canEdit, isVeined, onSend }: PieceBarProps) {
  const whole = cut.pieces.find((p) => p.id === wholeId(piece.id))!;
  const sheet = cut.plan.sheets.find((s) => s.placements.some((p) => p.pieceId === piece.id));
  const isTurned = sheet?.placements.find((p) => p.pieceId === piece.id)?.turned ?? false;
  const otherLot = cut.lots.find((lot) => lot !== sheet?.lot);
  const [width, setWidth] = useState(String(whole.widthIn));
  const [depth, setDepth] = useState(String(whole.depthIn));

  /** A size counts once it is a real length; half-typed numbers wait. */
  const measure = (nextWidth: string, nextDepth: string) => {
    setWidth(nextWidth);
    setDepth(nextDepth);
    const [w, d] = [Number(nextWidth), Number(nextDepth)].map((n) => Math.round(n * 4) / 4);
    if (w >= 2 && w <= LIMITS.run.max && d >= 2 && d <= LIMITS.depth.max) cut.resize(whole, w, d);
  };

  return (
    <div className="piece-bar">
      <p>
        <b>{piece.id}, {piece.label.toLowerCase()}</b>
        <small>{isVeined ? "Keeps the direction of the veins" : "May be turned"}</small>
      </p>
      <label className="field"><span>Measured length, in</span><input type="number" step="0.25" value={width} disabled={!canEdit} onChange={(e) => measure(e.target.value, depth)} /></label>
      <label className="field"><span>{piece.kind === "splash" ? "Height" : "Depth"}, in</span><input type="number" step="0.25" value={depth} disabled={!canEdit} onChange={(e) => measure(width, e.target.value)} /></label>
      {canEdit && sheet && !isVeined && <button className="btn" onClick={() => cut.place(piece, { lot: sheet.lot, turned: !isTurned })}><RotateCw /> Turn</button>}
      {canEdit && otherLot && <button className="btn" onClick={() => { cut.place(piece, { lot: otherLot, turned: isTurned }); onSend(otherLot); }}><ArrowRightLeft /> To {otherLot}</button>}
    </div>
  );
}
