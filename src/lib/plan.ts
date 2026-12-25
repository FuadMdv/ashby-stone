import type { Shape } from "./layout";

/** Counters seen from above, in inches. Wall A or the back wall runs along the top. */

export type Point = [x: number, y: number];

/** Room between the two counters of a galley. */
export const AISLE = 40;
const rectangle = (x: number, y: number, w: number, h: number): Point[] => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];

/** How far the counters reach, seen from above. */
export const reachOf = (parts: Point[][]): Point => parts.flat().reduce<Point>((most, [x, y]) => [Math.max(most[0], x), Math.max(most[1], y)], [0, 0]);

export function outlines(shape: Shape, [a, b = 0, c = 0]: number[], depth: number): Point[][] {
  switch (shape) {
    case "l":
      return [[[0, 0], [a, 0], [a, b], [a - depth, b], [a - depth, depth], [0, depth]]];
    case "u":
      return [[[0, 0], [b, 0], [b, c], [b - depth, c], [b - depth, depth], [depth, depth], [depth, a], [0, a]]];
    case "galley":
      return [rectangle(0, 0, a, depth), rectangle(0, depth + AISLE, b, depth)];
    default:
      return [rectangle(0, 0, a, depth)];
  }
}
