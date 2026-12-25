import type { CSSProperties } from "react";
import { wholeDollars } from "@/lib/price";
import type { Week } from "@/lib/sales";

const STEP_CENTS = 1_000_000;

type MoneyByWeekProps = { weeks: Week[]; openMonday: string | null; onOpen: (monday: string | null) => void };

/** One column a week: everything quoted, with the won part solid at the bottom. */
export function MoneyByWeek({ weeks, openMonday, onOpen }: MoneyByWeekProps) {
  const steps = Math.max(1, Math.ceil(Math.max(...weeks.map((week) => week.quotedCents)) / STEP_CENTS));
  const share = (cents: number) => `${(cents / (steps * STEP_CENTS)) * 100}%`;

  return (
    <div className="money-chart">
      <div className="money-scale" aria-hidden="true">
        {Array.from({ length: steps + 1 }, (_, i) => (
          <i key={i} style={{ bottom: share(i * STEP_CENTS) }}><span>{i ? `$${(i * STEP_CENTS) / 100_000}k` : "$0"}</span></i>
        ))}
      </div>
      <div className="money-weeks">
        {weeks.map(({ monday, label, quotedCents, wonCents }, i) => {
          const isOpen = monday === openMonday;
          // Five names under sixteen weeks: every fourth one, and this week.
          const isNamed = i % 4 === 0 || i === weeks.length - 1;
          return (
            <button
              key={monday}
              type="button"
              aria-pressed={isOpen}
              aria-label={`${label}: ${wholeDollars(wonCents)} won, ${wholeDollars(quotedCents)} quoted`}
              data-faded={(openMonday && !isOpen) || undefined}
              style={{ "--top": share(quotedCents) } as CSSProperties}
              onClick={() => onOpen(isOpen ? null : monday)}
            >
              <i className="is-quoted" style={{ height: share(quotedCents - wonCents) }} />
              <i className="is-won" style={{ height: share(wonCents) }} />
              {(isNamed || isOpen) && <span className="money-name">{label}</span>}
              <span className="money-tip">
                <b>{label === "This week" ? label : `Week of ${label}`}</b>
                <span>{wholeDollars(wonCents)} won of {wholeDollars(quotedCents)}</span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
