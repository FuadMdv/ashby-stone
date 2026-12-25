import { addDays, daysBetween, isSunday } from "./clock";
import type { Hold } from "./types";

export const HOLD_DAYS = 3;
/** After this the slab goes back on sale, however nicely someone asks. */
export const LONGEST_HOLD_DAYS = 10;
export const OLD_REMNANT_DAYS = 90;

/** The yard is closed on Sundays, so a hold that would end then runs to Monday. */
const openDay = (day: string) => (isSunday(day) ? addDays(day, 1) : day);

export const holdEnd = (placedOn: string) => openDay(addDays(placedOn, HOLD_DAYS));

export const isActive = (hold: Hold, today: string) => hold.releasedOn === null && hold.lastDay >= today;

/** The new last day, or null when the hold has already run as long as it may. */
export function extendedEnd(hold: Hold): string | null {
  const next = openDay(addDays(hold.lastDay, HOLD_DAYS));
  return daysBetween(hold.placedOn, next) <= LONGEST_HOLD_DAYS ? next : null;
}
