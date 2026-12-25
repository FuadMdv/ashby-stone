import { toQuarter } from "./inches";
import type { Cutout, CutoutKind, Joint, Piece } from "./types";

export const SHAPES = ["straight", "l", "u", "galley", "island", "vanity"] as const;
export type Shape = (typeof SHAPES)[number];

/** One counter as a customer describes it: wall lengths, not piece lengths. */
export type Counter = {
  shape: Shape;
  /** Wall lengths in inches, one per run of the shape. */
  runs: number[];
  depth: number;
  backsplash: boolean;
  sinks: number;
  cooktops: number;
};

type ShapeInfo = { name: string; runs: { label: string; standard: number }[]; depthLabel: string; standardDepth: number };

export const SHAPE_INFO: Record<Shape, ShapeInfo> = {
  straight: { name: "Straight", runs: [{ label: "Wall A", standard: 108 }], depthLabel: "Depth", standardDepth: 25.5 },
  l: { name: "L shape", runs: [{ label: "Wall A", standard: 120 }, { label: "Wall B", standard: 84 }], depthLabel: "Depth", standardDepth: 25.5 },
  u: { name: "U shape", runs: [{ label: "Wall A", standard: 84 }, { label: "Wall B", standard: 120 }, { label: "Wall C", standard: 84 }], depthLabel: "Depth", standardDepth: 25.5 },
  galley: { name: "Galley", runs: [{ label: "Wall A", standard: 108 }, { label: "Wall B", standard: 96 }], depthLabel: "Depth", standardDepth: 25.5 },
  island: { name: "Island", runs: [{ label: "Length", standard: 72 }], depthLabel: "Width", standardDepth: 38 },
  vanity: { name: "Vanity", runs: [{ label: "Length", standard: 49 }], depthLabel: "Depth", standardDepth: 22.5 },
};

export const LIMITS = { run: { min: 12, max: 240 }, depth: { min: 12, max: 60 }, cutouts: 3 };

export const CUTOUT_SIZE: Record<CutoutKind, { width: number; depth: number }> = {
  sink: { width: 30, depth: 16 },
  cooktop: { width: 29, depth: 20 },
};

const SPLASH_HEIGHT = 4;
/** Stone that must stay between a cut-out and a seam, or it cracks on the way to the house. */
const CUTOUT_TO_SEAM = 3;
const SHORTEST_PART = 12;

type Run = { label: string; width: number; edge: number; joints: Joint[]; wall: boolean; canSeam: boolean };

/** The runs of a counter as cut lengths. In a corner one leg is shorter by the depth of the other. */
function runsOf({ shape, runs, depth }: Counter): Run[] {
  const [a, b = 0, c = 0] = runs;
  const wall = (label: string, width: number, joints: Joint[] = [], edge = width): Run => ({ label, width, edge, joints, wall: true, canSeam: true });

  switch (shape) {
    case "straight":
      return [wall("Counter", a)];
    case "galley":
      return [wall("Counter A", a), wall("Counter B", b)];
    case "l":
      return [
        wall("Long run", a, [{ seam: 1, side: "front", fromIn: a - depth, lengthIn: depth }], a - depth),
        wall("Return", b - depth, [{ seam: 1, side: "left", fromIn: 0, lengthIn: depth }]),
      ];
    case "u":
      return [
        wall("Back run", b, [
          { seam: 1, side: "front", fromIn: 0, lengthIn: depth },
          { seam: 2, side: "front", fromIn: b - depth, lengthIn: depth },
        ], b - 2 * depth),
        wall("Left leg", a - depth, [{ seam: 1, side: "right", fromIn: 0, lengthIn: depth }]),
        wall("Right leg", c - depth, [{ seam: 2, side: "left", fromIn: 0, lengthIn: depth }]),
      ];
    case "island":
      return [{ label: "Island", width: a, edge: 2 * (a + depth), joints: [], wall: false, canSeam: false }];
    case "vanity":
      return [{ label: "Vanity", width: a, edge: a + 2 * depth, joints: [], wall: true, canSeam: false }];
  }
}

/** The wall lengths that get a backsplash strip. */
const splashWalls = ({ shape, runs }: Counter) => (shape === "island" ? [] : runs);

/** A corner needs both walls longer than the counter is deep, or a leg would have no length left. */
export function counterProblem(counter: Counter): string | null {
  const legs = { l: [1], u: [0, 2] }[counter.shape as "l" | "u"] ?? [];
  const short = legs.find((i) => counter.runs[i] < counter.depth + SHORTEST_PART);
  if (short !== undefined) return `${SHAPE_INFO[counter.shape].runs[short].label} must be at least ${counter.depth + SHORTEST_PART} in for this depth.`;
  if (counter.shape === "u" && counter.runs[1] < 2 * counter.depth + SHORTEST_PART) return `Wall B must be at least ${2 * counter.depth + SHORTEST_PART} in for this depth.`;
  return null;
}

/** Sinks go on the first run, cooktops on the last one, spread evenly. */
function placeCutouts(widths: number[], sinks: number, cooktops: number): Cutout[][] {
  const kinds: CutoutKind[][] = widths.map(() => []);
  kinds[0].push(...Array<CutoutKind>(sinks).fill("sink"));
  kinds[kinds.length - 1].push(...Array<CutoutKind>(cooktops).fill("cooktop"));
  return kinds.map((list, i) => list.map((kind, n) => ({ kind, atIn: toQuarter((widths[i] * (n + 1)) / (list.length + 1)) })));
}

const letter = (index: number) => String.fromCharCode(65 + index);

/** Turns counters into the rectangles to cut, lettered A, B, C across the whole job. */
export function layoutPieces(counters: Counter[]): Piece[] {
  const pieces: Omit<Piece, "id">[] = [];
  let seams = 0;

  for (const counter of counters) {
    const runs = runsOf(counter);
    const cutouts = placeCutouts(runs.map((run) => run.width), counter.sinks, counter.cooktops);
    const firstSeam = seams;
    runs.forEach((run, i) => {
      const joints = run.joints.map((joint) => ({ ...joint, seam: joint.seam + firstSeam }));
      seams = Math.max(seams, ...joints.map((joint) => joint.seam));
      pieces.push({ label: run.label, kind: "top", widthIn: run.width, depthIn: counter.depth, canSeam: run.canSeam, edgeIn: run.edge, cutouts: cutouts[i], joints });
    });
    if (counter.backsplash) {
      splashWalls(counter).forEach((wall, i, walls) => {
        const label = walls.length > 1 ? `Backsplash ${letter(i)}` : "Backsplash";
        pieces.push({ label, kind: "splash", widthIn: wall, depthIn: SPLASH_HEIGHT, canSeam: true, edgeIn: 0, cutouts: [], joints: [] });
      });
    }
  }
  return pieces.map((piece, i) => ({ id: letter(i), ...piece }));
}

/** What people in the shop call a job. */
export const jobTitle = (pieces: Piece[]) => (pieces.length > 1 ? "Kitchen" : pieces[0].label);

/** The same piece after someone measured again: cut-outs keep their place in proportion, a corner stays at its end. */
export function resizePiece(piece: Piece, widthIn: number, depthIn: number): Piece {
  const longer = widthIn - piece.widthIn;
  const atRightEnd = (joint: Joint) => joint.side === "front" && joint.fromIn + joint.lengthIn === piece.widthIn;
  return {
    ...piece,
    widthIn,
    depthIn,
    edgeIn: Math.max(0, piece.edgeIn * (widthIn / piece.widthIn)),
    cutouts: piece.cutouts.map((cut) => ({ ...cut, atIn: toQuarter((cut.atIn * widthIn) / piece.widthIn) })),
    joints: piece.joints.map((joint) => {
      if (joint.side !== "front") return { ...joint, lengthIn: depthIn };
      return atRightEnd(joint) ? { ...joint, fromIn: Math.max(0, joint.fromIn + longer) } : joint;
    }),
  };
}

/** Seam numbers in use, so each seam is counted once although two pieces share it. */
export const seamNumbers = (pieces: Piece[]) => new Set(pieces.flatMap((piece) => piece.joints.map((joint) => joint.seam)));

/** The place nearest the middle where a seam misses every cut-out and both parts still fit the slab. */
function seamPosition(piece: Piece, longest: number): number | null {
  const middle = toQuarter(piece.widthIn / 2);
  for (let step = 0; step < middle; step += 1) {
    for (const at of [middle - step, middle + step]) {
      const parts = [at, piece.widthIn - at];
      if (Math.min(...parts) < SHORTEST_PART || Math.max(...parts) > longest) continue;
      if (piece.cutouts.every((cut) => Math.abs(cut.atIn - at) >= CUTOUT_SIZE[cut.kind].width / 2 + CUTOUT_TO_SEAM)) return at;
    }
  }
  return null;
}

/** Joins a long run from two parts. Returns null when no safe place for the seam exists. */
export function splitPiece(piece: Piece, seam: number, longest: number): [Piece, Piece] | null {
  if (!piece.canSeam) return null;
  const at = seamPosition(piece, longest);
  if (at === null) return null;

  const part = (n: 1 | 2, from: number, to: number): Piece => {
    const joints = piece.joints.flatMap((joint): Joint[] => {
      if (joint.side === "left") return n === 1 ? [joint] : [];
      if (joint.side === "right") return n === 2 ? [joint] : [];
      const start = Math.max(joint.fromIn, from);
      const end = Math.min(joint.fromIn + joint.lengthIn, to);
      return end > start ? [{ ...joint, fromIn: start - from, lengthIn: end - start }] : [];
    });
    joints.push({ seam, side: n === 1 ? "right" : "left", fromIn: 0, lengthIn: piece.depthIn });
    return {
      ...piece,
      id: `${piece.id}${n}`,
      widthIn: to - from,
      edgeIn: (piece.edgeIn * (to - from)) / piece.widthIn,
      cutouts: piece.cutouts.filter((cut) => cut.atIn > from && cut.atIn < to).map((cut) => ({ ...cut, atIn: cut.atIn - from })),
      joints,
    };
  };
  return [part(1, 0, at), part(2, at, piece.widthIn)];
}
