/** Lengths are kept in inches, rounded to a quarter: finer than that, a tape measure in a kitchen is guessing. */
export const toQuarter = (inches: number) => Math.round(inches * 4) / 4;

const FRACTIONS: Record<string, string> = { "0.25": "¼", "0.5": "½", "0.75": "¾" };

/** 25.5 becomes "25½" */
export function inches(value: number): string {
  const rounded = toQuarter(value);
  const whole = Math.floor(rounded);
  const fraction = FRACTIONS[String(rounded - whole)] ?? "";
  return whole === 0 && fraction ? fraction : `${whole}${fraction}`;
}

/** "126 × 63 in" */
export const size = (width: number, height: number) => `${inches(width)} × ${inches(height)} in`;

/** Square feet to one decimal: the unit stone is sold in. */
export const sqft = (squareInches: number) => Math.round((squareInches / 144) * 10) / 10;
