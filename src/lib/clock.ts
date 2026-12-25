/** "Today" is fixed, so the sample yard always shows the same holds and dates. A live copy would read the clock here. */
export const TODAY = "2026-11-17";

const DAY = 86_400_000;
const toDate = (day: string) => new Date(`${day}T12:00:00Z`);

export function addDays(day: string, days: number): string {
  return new Date(toDate(day).getTime() + days * DAY).toISOString().slice(0, 10);
}

export function daysBetween(from: string, to: string): number {
  return Math.round((toDate(to).getTime() - toDate(from).getTime()) / DAY);
}

export const isSunday = (day: string) => toDate(day).getUTCDay() === 0;

const format = (day: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-US", { timeZone: "UTC", ...options }).format(toDate(day));

/** "Tuesday, November 17" */
export const longDay = (day: string) => format(day, { weekday: "long", month: "long", day: "numeric" });
/** "Tue, Nov 17" */
export const shortDay = (day: string) => format(day, { weekday: "short", month: "short", day: "numeric" });
/** "Nov 17" */
export const monthDay = (day: string) => format(day, { month: "short", day: "numeric" });
