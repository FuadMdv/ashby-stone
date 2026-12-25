/** Reads lengths the way contractors write them and returns inches. Used to check the model, not to replace it. */

const FRACTION: Record<string, number> = { "¼": 0.25, "½": 0.5, "¾": 0.75 };
const NUMBER = String.raw`\d+(?:\.\d+)?(?:\s*[¼½¾]|[\s-]+\d\/\d)?`;
const FEET = String.raw`(?:'|’|ft\b|feet\b|foot\b)`;
const LENGTH = new RegExp(String.raw`(${NUMBER})\s*(?:(${FEET})\s*(?:(${NUMBER})\s*(?:"|”|in\b|inch(?:es)?\b)?)?|("|”|in\b|inch(?:es)?\b)|(cm\b))?`, "gi");

function toNumber(text: string): number {
  const [, whole, sign, top, bottom] = text.match(/^(\d+(?:\.\d+)?)(?:\s*([¼½¾])|[\s-]+(\d)\/(\d))?$/)!;
  return Number(whole) + (sign ? FRACTION[sign] : 0) + (top ? Number(top) / Number(bottom) : 0);
}

/** Every length these words could mean. "6 by 3" has no unit, so both feet and inches are possible. */
export function lengthsIn(words: string): number[] {
  return [...words.matchAll(LENGTH)].flatMap(([, first, feet, rest, inch, cm]) => {
    const value = toNumber(first.trim());
    if (feet) return [value * 12 + (rest ? toNumber(rest.trim()) : 0)];
    if (inch) return [value];
    if (cm) return [value / 2.54];
    return [value, value * 12];
  });
}
