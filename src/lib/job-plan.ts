import { applyMoves, MAX_SEAMS, planCut, type CutPlan, type FitResult, type Sheet } from "./fit";
import { resizePiece } from "./layout";
import type { Move, Piece, Stone } from "./types";

export type PlanChange = {
  /** Sizes measured at the house, by piece. */
  sizes: { id: string; widthIn: number; depthIn: number }[];
  moves: Move[] | null;
};

type JobPlan = {
  pieces: Piece[];
  /** What the shop would cut now. */
  result: FitResult;
  /** The tightest plan the code finds, to compare a hand-made one with. */
  best: CutPlan | null;
};

/** The browser and the server both work out a job here, so the screen never shows a plan the server would refuse. */
export function jobPlan(jobPieces: Piece[], slabs: Sheet[], stone: Pick<Stone, "veined">, { sizes, moves }: PlanChange): JobPlan {
  const pieces = jobPieces.map((piece) => {
    const size = sizes.find((s) => s.id === piece.id);
    return size ? resizePiece(piece, size.widthIn, size.depthIn) : piece;
  });
  const sheets = slabs.map(({ lot, widthIn, heightIn }) => ({ lot, widthIn, heightIn }));
  const best = planCut(pieces, sheets, { veined: stone.veined, extraSeams: MAX_SEAMS });
  if (!best.fits) return { pieces, result: best, best: null };
  return { pieces, result: moves ? applyMoves(best.plan, sheets, moves, stone.veined) : best, best: best.plan };
}
