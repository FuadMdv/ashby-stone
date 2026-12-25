import type { Placement, SheetPlan } from "./fit";
import { CUTOUT_SIZE, layoutPieces, type Counter, type Shape } from "./layout";
import { AISLE } from "./plan";
import type { CutoutKind } from "./types";

/**
 * Takes the pieces off the slab and puts them together as the kitchen seen from above.
 * Each piece keeps the very stone it is cut from. All lengths are inches.
 */

/** An SVG matrix. Every one here is a move and a quarter turn, never a mirror: stone cannot be flipped over. */
type Matrix = [a: number, b: number, c: number, d: number, x: number, y: number];

export type KitchenPart = {
  id: string;
  widthIn: number;
  depthIn: number;
  sheet: { widthIn: number; heightIn: number };
  /** From the slab to the piece: along its wall, and out into the room. */
  fromSlab: Matrix;
  /** From the piece to the kitchen. */
  toKitchen: Matrix;
};
export type KitchenOpening = { kind: CutoutKind; x: number; y: number; width: number; depth: number; toKitchen: Matrix };

const along = {
  topWall: (x: number, y: number): Matrix => [1, 0, 0, 1, x, y],
  rightWall: (x: number, y: number): Matrix => [0, 1, -1, 0, x, y],
  leftWall: (y: number): Matrix => [0, -1, 1, 0, 0, y],
  bottomWall: (x: number, y: number): Matrix => [-1, 0, 0, -1, x, y],
};

/** Where each run of the counter stands, in the order `layoutPieces` cuts them. */
function wallsOf({ shape, runs: [a, b = 0], depth }: Counter): Matrix[] {
  switch (shape) {
    case "l":
      return [along.topWall(0, 0), along.rightWall(a, depth)];
    case "u":
      return [along.topWall(0, 0), along.leftWall(a), along.rightWall(b, depth)];
    case "galley":
      return [along.topWall(0, 0), along.bottomWall(b, 2 * depth + AISLE)];
    default:
      return [along.topWall(0, 0)];
  }
}

const shifted = ([a, b, c, d, x, y]: Matrix, by: number): Matrix => [a, b, c, d, x + a * by, y + b * by];

const fromSlab = ({ x, y, width, turned }: Placement): Matrix => (turned ? [0, -1, 1, 0, -y, x + width] : [1, 0, 0, 1, -x, -y]);

type Side = "top" | "right" | "bottom" | "left";

/** The side of the drawing each wall of a shape is on, in the order of `runs`. */
export const WALL_SIDES: Record<Shape, Side[]> = { straight: ["top"], l: ["top", "right"], u: ["left", "top", "right"], galley: ["top", "bottom"], island: ["top"], vanity: ["top"] };

export function assembleKitchen(counter: Counter, sheets: SheetPlan[]): { parts: KitchenPart[]; openings: KitchenOpening[] } {
  const walls = wallsOf(counter);
  const tops = layoutPieces([counter]).filter((piece) => piece.kind === "top");
  const placed = sheets.flatMap((sheet) => sheet.placements.map((place) => ({ sheet, place })));

  const parts = tops.flatMap((piece, i) => {
    // A run that was too long is joined from parts: "A1" stands before "A2".
    const ofPiece = placed.filter(({ place }) => place.pieceId.startsWith(piece.id)).sort((p, q) => p.place.pieceId.localeCompare(q.place.pieceId));
    let start = 0;
    return ofPiece.map(({ sheet, place }): KitchenPart => {
      const widthIn = place.turned ? place.height : place.width;
      const toKitchen = shifted(walls[i], start);
      start += widthIn;
      return { id: place.pieceId, widthIn, depthIn: piece.depthIn, sheet: { widthIn: sheet.widthIn, heightIn: sheet.heightIn }, fromSlab: fromSlab(place), toKitchen };
    });
  });

  const openings = tops.flatMap((piece, i) =>
    piece.cutouts.map(({ kind, atIn }): KitchenOpening => {
      const { width, depth } = CUTOUT_SIZE[kind];
      return { kind, x: atIn - width / 2, y: (piece.depthIn - depth) / 2, width, depth, toKitchen: walls[i] };
    }),
  );
  return { parts, openings };
}
