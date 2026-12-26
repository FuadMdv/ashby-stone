import { addDays, daysBetween, isSunday, monthDay, shortDay } from "@/lib/clock";
import type { HoldRow } from "@/lib/yard";

const DAYS_BEFORE = 7;
const DAYS_SHOWN = 14;

type HoldCalendarProps = { holds: HoldRow[]; today: string; openId: string; onOpen: (id: string) => void };

/** Two weeks, a row for each hold. The slab itself is the bar, and its pale part is one more extension. */
export function HoldCalendar({ holds, today, openId, onOpen }: HoldCalendarProps) {
  const firstDay = addDays(today, -DAYS_BEFORE);
  const days = Array.from({ length: DAYS_SHOWN }, (_, i) => addDays(firstDay, i));
  const left = (day: string) => (Math.min(DAYS_SHOWN, Math.max(0, daysBetween(firstDay, day))) / DAYS_SHOWN) * 100;
  /** A bar covers its last day in full. */
  const bar = (from: string, to: string) => ({ left: `${left(from)}%`, width: `${left(addDays(to, 1)) - left(from)}%` });

  return (
    <section className="card hold-calendar">
      <div className="hold-row hold-days" aria-hidden="true">
        <p><i className="is-hold" />Hold<i className="is-more" />Can be extended</p>
        <div>
          {days.map((day) => <span key={day} data-today={day === today || undefined} style={bar(day, day)}>{day === today ? "Today" : monthDay(day).split(" ")[1]}</span>)}
        </div>
      </div>
      {holds.map((hold) => (
        <button key={hold.id} type="button" className="hold-row" aria-pressed={hold.id === openId} onClick={() => onOpen(hold.id)}>
          <span className="hold-who"><b>{hold.customer}</b><small>{hold.stoneName}</small></span>
          <span className="hold-line">
            {days.map((day) => <i key={day} data-today={day === today || undefined} data-closed={isSunday(day) || undefined} style={bar(day, day)} />)}
            {hold.extendTo && <em style={{ ...bar(hold.placedOn, hold.extendTo), backgroundImage: `url(${hold.stonePhoto})` }} />}
            <strong style={{ ...bar(hold.placedOn, hold.lastDay), backgroundImage: `url(${hold.stonePhoto})` }} />
          </span>
          <span className={hold.lastDay === today ? "bad" : "quiet"}>{hold.lastDay === today ? "Ends today" : shortDay(hold.lastDay)}</span>
        </button>
      ))}
    </section>
  );
}
