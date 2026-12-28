"use client";

import { CalendarClock, CalendarPlus, Hourglass, Undo2 } from "lucide-react";
import { useRef, useState } from "react";
import { monthDay, shortDay } from "@/lib/clock";
import { size } from "@/lib/inches";
import type { HoldRow } from "@/lib/yard";
import { useSend } from "../useSend";
import { HoldCalendar } from "./HoldCalendar";
import { Tile, Tiles } from "./Tiles";

/** One hold with its decision on top, and all of them on a calendar below. A click on a row brings that hold up. */
export function HoldsDesk({ holds, today, canManage }: { holds: HoldRow[]; today: string; canManage: boolean }) {
  const { send, isSending, problem } = useSend();
  const [openId, setOpenId] = useState<string | null>(null);
  const top = useRef<HTMLElement>(null);
  // A released hold leaves the list, and the next one to end takes its place.
  const open = holds.find((hold) => hold.id === openId) ?? holds[0];
  if (!open) return <section className="card card-body"><h2>Nothing is on hold</h2><p>Every slab that is not booked can be sold.</p></section>;

  const change = (action: "extend" | "release") => {
    // A hold that was kept stays on top, so its new date can be read.
    setOpenId(open.id);
    return send("PATCH", `/api/holds/${open.id}`, { action });
  };

  /** On a phone the row may be far below the hold it opens. */
  const showHold = (id: string) => {
    setOpenId(id);
    top.current?.scrollIntoView({ block: "nearest" });
  };

  return (
    <div className="holds">
      <section className="card hold-open" ref={top}>
        <i style={{ backgroundImage: `url(${open.stonePhoto})` }} />
        <div>
          <h2>{open.customer}&rsquo;s hold ends {open.lastDay === today ? "today" : shortDay(open.lastDay)}</h2>
          <p>{open.stoneName}, lot {open.lot}, {size(open.widthIn, open.heightIn)}. Held since {monthDay(open.placedOn)}.{open.email && ` ${open.email}`}</p>
          {canManage && (
            <div className="hold-actions">
              <button className="btn btn-primary" disabled={isSending || !open.extendTo} onClick={() => change("extend")}><CalendarPlus /> {open.extendTo ? `Keep until ${monthDay(open.extendTo)}` : "No more days"}</button>
              <button className="btn" disabled={isSending} onClick={() => change("release")}><Undo2 /> Release the slab</button>
              {problem && <p className="bad" role="alert">{problem}</p>}
            </div>
          )}
        </div>
      </section>
      <Tiles>
        <Tile isLead icon={<Hourglass />} title="Slabs on hold" value={holds.length}>{new Set(holds.map((hold) => hold.stoneName)).size} stones</Tile>
        <Tile icon={<CalendarClock />} title="End today" value={holds.filter((hold) => hold.lastDay === today).length}>free tomorrow</Tile>
      </Tiles>
      <HoldCalendar holds={holds} today={today} openId={open.id} onOpen={showHold} />
    </div>
  );
}
