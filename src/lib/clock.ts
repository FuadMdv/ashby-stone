import { hasRealClock, wallTime } from "@/company/clock";

/** The sample yard belongs to one fixed day, so it always shows the same holds and dates. */
export const TODAY = "2026-11-17";

/** New York time. */
export const TIME_ZONE = "America/New_York";
export const today = () => (hasRealClock() ? wallTime(TIME_ZONE).slice(0, 10) : TODAY);

export function greeting() {
  const hour = hasRealClock() ? Number(wallTime(TIME_ZONE).slice(11, 13)) : 9;
  return hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
}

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
