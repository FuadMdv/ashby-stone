import { inches } from "./inches";
import { seamNumbers, splitPiece } from "./layout";
import type { Move, Piece } from "./types";

/** The raw rim of a slab is chipped, so an inch on every side is never used. */
export const TRIM = 1;
/** What the saw blade turns into dust between two pieces. */
export const KERF = 0.25;
/** A leftover goes back on the rack only if a bathroom vanity can still be cut from it. */
export const SMALLEST_REMNANT = { long: 36, short: 25 };

/** Seams the shop may add when a job does not go on its slab otherwise. */
export const MAX_SEAMS = 2;

/** How many half-finished layouts are kept at each step. More finds slightly tighter plans, slower. */
const BEAM = 16;
/** No run shorter than this is joined just to save stone. */
const SEAM_FROM = 48;

export type Rect = { x: number; y: number; width: number; height: number };
export type Placement = Rect & { pieceId: string; turned: boolean };
export type Sheet = { lot: string; widthIn: number; heightIn: number };
export type SheetPlan = Sheet & { placements: Placement[]; remnants: Rect[] };

export type CutPlan = {
  sheets: SheetPlan[];
  /** The pieces as they are cut: a joined run appears here as its two parts. */
  pieces: Piece[];
  /** Seams in the counter itself. Joins in a backsplash strip are not counted. */
  seams: number;
  area: { slab: number; pieces: number; remnant: number; waste: number };
  wastePercent: number;
};

export type FitResult = { fits: true; plan: CutPlan } | { fits: false; reason: string };

export type FitOptions = {
  veined: boolean;
  /** How many seams may be added beyond the corners the shape already has. */
  extraSeams: number;
};

type FreeRect = Rect & { sheet: number };
type Layout = { free: FreeRect[]; placed: (Placement & { sheet: number })[] };

const areaOf = (rect: { width: number; height: number }) => rect.width * rect.height;
const usable = (sheet: Sheet) => ({ width: sheet.widthIn - 2 * TRIM, height: sheet.heightIn - 2 * TRIM });

const waysToLay = (piece: Piece, veined: boolean) => {
  const straight = { width: piece.widthIn, height: piece.depthIn, turned: false };
  return veined ? [straight] : [straight, { width: piece.depthIn, height: piece.widthIn, turned: true }];
};

const fitsAlone = (piece: Piece, sheets: Sheet[], veined: boolean) =>
  sheets.some((sheet) => {
    const space = usable(sheet);
    return waysToLay(piece, veined).some((way) => way.width <= space.width && way.height <= space.height);
  });

/** A bridge saw cuts from edge to edge. After a piece is taken, the rest splits in two rectangles, one way or the other. */
function cutsAfter(rect: FreeRect, width: number, height: number): FreeRect[][] {
  const restWidth = rect.width - width - KERF;
  const restHeight = rect.height - height - KERF;
  const keep = (rects: FreeRect[]) => rects.filter((r) => r.width > 0 && r.height > 0);
  const right = { sheet: rect.sheet, x: rect.x + width + KERF, y: rect.y, width: restWidth };
  const below = { sheet: rect.sheet, x: rect.x, y: rect.y + height + KERF, height: restHeight };
  return [
    keep([{ ...right, height }, { ...below, width: rect.width }]),
    keep([{ ...right, height: rect.height }, { ...below, width }]),
  ];
}

const sheetsUsed = (layout: Layout) => new Set(layout.placed.map((p) => p.sheet)).size;
const largestFree = (layout: Layout) => Math.max(0, ...layout.free.map(areaOf));

/** Fewer slabs first, then the biggest single leftover: one large remnant sells, three strips do not. */
const betterFirst = (a: Layout, b: Layout) => sheetsUsed(a) - sheetsUsed(b) || largestFree(b) - largestFree(a);

/** Places the pieces one by one, keeping only the most promising layouts at each step. */
function pack(pieces: Piece[], sheets: Sheet[], veined: boolean): Layout | null {
  const start: Layout = { placed: [], free: sheets.map((sheet, i) => ({ sheet: i, x: TRIM, y: TRIM, ...usable(sheet) })) };
  const orders = [
    [...pieces].sort((a, b) => b.widthIn * b.depthIn - a.widthIn * a.depthIn),
    [...pieces].sort((a, b) => b.depthIn - a.depthIn || b.widthIn - a.widthIn),
  ];
  const finished = orders.flatMap((order) => {
    let layouts = [start];
    for (const piece of order) {
      const next: Layout[] = [];
      for (const layout of layouts) {
        layout.free.forEach((rect, i) => {
          for (const way of waysToLay(piece, veined)) {
            if (way.width > rect.width || way.height > rect.height) continue;
            const others = layout.free.filter((_, n) => n !== i);
            const placed = [...layout.placed, { sheet: rect.sheet, pieceId: piece.id, x: rect.x, y: rect.y, ...way }];
            for (const rest of cutsAfter(rect, way.width, way.height)) next.push({ placed, free: [...others, ...rest] });
          }
        });
      }
      layouts = next.sort(betterFirst).slice(0, BEAM);
    }
    return layouts;
  });
  return finished.sort(betterFirst)[0] ?? null;
}

const isRemnantSize = ({ width, height }: Rect) =>
  Math.max(width, height) >= SMALLEST_REMNANT.long && Math.min(width, height) >= SMALLEST_REMNANT.short;

function sheetPlans(layout: Layout, sheets: Sheet[]): SheetPlan[] {
  return sheets.flatMap((sheet, i): SheetPlan[] => {
    const placements = layout.placed.filter((p) => p.sheet === i).map(({ pieceId, x, y, width, height, turned }) => ({ pieceId, x, y, width, height, turned }));
    if (placements.length === 0) return [];
    const remnants = layout.free.filter((r) => r.sheet === i && isRemnantSize(r)).map(({ x, y, width, height }) => ({ x, y, width, height }));
    return [{ ...sheet, placements, remnants }];
  });
}

/** Where every square inch of the slabs goes. The three parts always add up to the whole. */
function measure(used: SheetPlan[], pieces: Piece[]): CutPlan {
  const sum = (rects: Rect[]) => rects.reduce((total, rect) => total + areaOf(rect), 0);
  const slab = used.reduce((total, sheet) => total + sheet.widthIn * sheet.heightIn, 0);
  const cut = sum(used.flatMap((sheet) => sheet.placements));
  const remnant = sum(used.flatMap((sheet) => sheet.remnants));
  const waste = slab - cut - remnant;
  return {
    sheets: used,
    pieces,
    seams: seamNumbers(pieces.filter((piece) => piece.kind === "top")).size,
    area: { slab, pieces: cut, remnant, waste },
    wastePercent: Math.round((waste / slab) * 100),
  };
}

function reasonFor(piece: Piece, sheets: Sheet[], veined: boolean): string {
  const width = Math.max(...sheets.map((sheet) => usable(sheet).width));
  const height = Math.max(...sheets.map((sheet) => usable(sheet).height));
  if (piece.widthIn > width) return `${piece.label} is ${inches(piece.widthIn - width)} in too long for this stone.`;
  if (piece.depthIn > height) {
    const turning = veined && piece.depthIn <= width ? " The veins run lengthwise, so it cannot be turned." : "";
    return `${piece.label} is ${inches(piece.depthIn - height)} in too deep for this stone.${turning}`;
  }
  return `${piece.label} does not fit on this stone.`;
}

/** Can these pieces be cut from these slabs? If so, returns where each one goes and what is left over. */
export function planCut(wanted: Piece[], sheets: Sheet[], { veined, extraSeams }: FitOptions): FitResult {
  const longest = Math.max(...sheets.map((sheet) => usable(sheet).width));
  let pieces = wanted;
  let seamsLeft = extraSeams;

  const join = (piece: Piece): boolean => {
    if (piece.kind === "top" && seamsLeft === 0) return false;
    const parts = splitPiece(piece, Math.max(0, ...seamNumbers(pieces)) + 1, longest);
    if (!parts) return false;
    if (piece.kind === "top") seamsLeft -= 1;
    pieces = pieces.flatMap((p) => (p.id === piece.id ? parts : [p]));
    return true;
  };

  // A run longer than the slab has to be joined. If it may not be, nothing else matters.
  for (let tooBig; (tooBig = pieces.find((piece) => !fitsAlone(piece, sheets, veined))); ) {
    if (tooBig.widthIn <= longest || !join(tooBig)) return { fits: false, reason: reasonFor(tooBig, sheets, veined) };
  }

  const space = sheets.reduce((total, sheet) => total + areaOf(usable(sheet)), 0);
  const needed = pieces.reduce((total, piece) => total + piece.widthIn * piece.depthIn, 0);
  if (needed > space) return { fits: false, reason: "The pieces need more stone than there is here." };

  for (;;) {
    const layout = pack(pieces, sheets, veined);
    if (layout) return { fits: true, plan: measure(sheetPlans(layout, sheets), pieces) };
    const next = pieces.filter((p) => p.kind === "top" && p.canSeam && p.widthIn >= SEAM_FROM).sort((a, b) => b.widthIn - a.widthIn)[0];
    if (!next || !join(next)) return { fits: false, reason: "Each piece fits, but not all of them together." };
  }
}

const isClear = (a: Rect, b: Rect) =>
  a.x + a.width + KERF <= b.x || b.x + b.width + KERF <= a.x || a.y + a.height + KERF <= b.y || b.y + b.height + KERF <= a.y;

/** Can a saw that only cuts from edge to edge free every one of these? */
export function isSawable(rects: Rect[]): boolean {
  if (rects.length <= 1) return true;
  const separates = (start: "x" | "y", length: "width" | "height") =>
    rects.some((rect) => {
      const cut = rect[start] + rect[length];
      const before = rects.filter((r) => r[start] + r[length] <= cut);
      const after = rects.filter((r) => r[start] >= cut + KERF);
      return after.length > 0 && before.length + after.length === rects.length && isSawable(before) && isSawable(after);
    });
  return separates("x", "width") || separates("y", "height");
}

/** The largest leftovers around pieces that were placed by hand. */
function leftovers(sheet: Sheet, placements: Rect[]): Rect[] {
  const space = usable(sheet);
  const kept: Rect[] = [];
  for (;;) {
    const taken = [...placements, ...kept];
    const lefts = [TRIM, ...taken.map((r) => r.x + r.width + KERF)];
    const tops = [TRIM, ...taken.map((r) => r.y + r.height + KERF)];
    const rights = [TRIM + space.width, ...taken.map((r) => r.x - KERF)];
    const bottoms = [TRIM + space.height, ...taken.map((r) => r.y - KERF)];
    const free = lefts
      .flatMap((x) => rights.flatMap((right) => tops.flatMap((y) => bottoms.map((bottom) => ({ x, y, width: right - x, height: bottom - y })))))
      .filter((rect) => rect.width > 0 && rect.height > 0 && isRemnantSize(rect) && taken.every((r) => isClear(rect, r)))
      .sort((a, b) => areaOf(b) - areaOf(a))
      .find((rect) => isSawable([...taken, rect]));
    if (!free) return kept;
    kept.push(free);
  }
}

/** The plan after someone moved pieces by hand, or in words what is wrong with it. */
export function applyMoves(plan: CutPlan, sheets: Sheet[], moves: Move[], veined: boolean): FitResult {
  const layouts = sheets.map((sheet) => ({ sheet, placements: [] as Placement[] }));
  for (const piece of plan.pieces) {
    const own = moves.filter((move) => move.pieceId === piece.id);
    const layout = layouts.find(({ sheet }) => sheet.lot === own[0]?.lot);
    if (own.length !== 1 || !layout) return { fits: false, reason: `${piece.label} has no place on the slab.` };
    const { x, y, turned } = own[0];
    if (turned && veined) return { fits: false, reason: "The veins run lengthwise, so a piece cannot be turned." };
    const [width, height] = turned ? [piece.depthIn, piece.widthIn] : [piece.widthIn, piece.depthIn];
    const { sheet, placements } = layout;
    const place = { pieceId: piece.id, x, y, width, height, turned };
    if (x < TRIM || y < TRIM || x + width > sheet.widthIn - TRIM || y + height > sheet.heightIn - TRIM) return { fits: false, reason: `${piece.label} runs over the edge of the slab.` };
    if (!placements.every((other) => isClear(place, other))) return { fits: false, reason: `${piece.label} is too close to another piece. The saw needs ¼ in.` };
    placements.push(place);
  }
  if (!layouts.every(({ placements }) => isSawable(placements))) return { fits: false, reason: "The saw cuts from edge to edge and cannot free these pieces." };

  const used = layouts.filter(({ placements }) => placements.length > 0).map(({ sheet, placements }) => ({ ...sheet, placements, remnants: leftovers(sheet, placements) }));
  return { fits: true, plan: measure(used, plan.pieces) };
}

export const movesOf = (plan: CutPlan): Move[] =>
  plan.sheets.flatMap((sheet) => sheet.placements.map(({ pieceId, x, y, turned }) => ({ pieceId, lot: sheet.lot, x, y, turned })));

/** How close, in inches, a dragged piece must come to an edge before it settles against it. */
const PULL = 1.5;

const nearest = (value: number, edges: number[]) =>
  edges.reduce((best, edge) => (Math.abs(edge - value) < Math.abs(best - value) ? edge : best), Infinity);

/** Edges a piece can rest against: the rim, its neighbours with room for the blade, or in line with them. */
function restingPlaces(size: { width: number; height: number }, sheet: Sheet, others: Rect[]) {
  const xs = [TRIM, sheet.widthIn - TRIM - size.width, ...others.flatMap((o) => [o.x, o.x + o.width + KERF, o.x - KERF - size.width])];
  const ys = [TRIM, sheet.heightIn - TRIM - size.height, ...others.flatMap((o) => [o.y, o.y + o.height + KERF, o.y - KERF - size.height])];
  return { xs: xs.filter((x) => x >= TRIM), ys: ys.filter((y) => y >= TRIM) };
}

/** Pulls a dragged piece to the nearest edge, or to the quarter inch. */
export function snap(rect: Rect, sheet: Sheet, others: Rect[]): { x: number; y: number } {
  const { xs, ys } = restingPlaces(rect, sheet, others);
  const settle = (value: number, edges: number[]) => {
    const edge = nearest(value, edges);
    return Math.abs(edge - value) <= PULL ? edge : Math.round(value * 4) / 4;
  };
  return { x: settle(rect.x, xs), y: settle(rect.y, ys) };
}

/** The tightest place for one piece while the others stay where they are. Used to turn a piece or send it to the other slab. */
export function bestSpot(plan: CutPlan, sheets: Sheet[], piece: Piece, target: { lot: string; turned: boolean }, veined: boolean): Move[] | null {
  const sheet = sheets.find((s) => s.lot === target.lot);
  if (!sheet) return null;
  const others = movesOf(plan).filter((move) => move.pieceId !== piece.id);
  const neighbours = plan.sheets.find((s) => s.lot === target.lot)?.placements.filter((p) => p.pieceId !== piece.id) ?? [];
  const size = target.turned ? { width: piece.depthIn, height: piece.widthIn } : { width: piece.widthIn, height: piece.depthIn };
  const { xs, ys } = restingPlaces(size, sheet, neighbours);

  const options = xs.flatMap((x) =>
    ys.flatMap((y) => {
      const moves = [...others, { pieceId: piece.id, ...target, x, y }];
      const result = applyMoves(plan, sheets, moves, veined);
      return result.fits ? [{ moves, waste: result.plan.area.waste }] : [];
    }),
  );
  return options.sort((a, b) => a.waste - b.waste)[0]?.moves ?? null;
}
