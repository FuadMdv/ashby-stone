"use client";

import { CalendarPlus, CircleDollarSign, Hourglass, Scissors, Undo2, Wallet } from "lucide-react";
import Link from "next/link";
import type { FormEvent } from "react";
import { size, sqft } from "@/lib/inches";
import { dollars, wholeDollars } from "@/lib/price";
import type { SlabRow } from "@/lib/yard";
import { Facts, type FactRow } from "../ui";
import { useSend } from "../useSend";
import { Tile, Tiles } from "./Tiles";

/** Where the slab stands with customers, in one sentence. */
function storyOf({ status, hold, job }: SlabRow): string {
  if (job) return `${status.word} for ${job.customer}, ${job.title.toLowerCase()}`;
  if (hold) return `${status.word}, ${hold.customer}`;
  return "Free to sell";
}

/** Everything about one slab, with what can be done to it now. */
export function SlabDetails({ slab, canHold }: { slab: SlabRow; canHold: boolean }) {
  const { send, isSending, problem } = useSend();
  const { stone, hold, job } = slab;
  const changeHold = (action: "extend" | "release") => send("PATCH", `/api/holds/${hold?.id}`, { action });

  const placeHold = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    return send("POST", "/api/holds", { lot: slab.lot, customer: form.get("customer"), email: form.get("email") });
  };

  return (
    <section className="card slab-details">
      <i style={{ backgroundImage: `url(${stone.photo})` }} />
      <h2>{stone.name}, {slab.lot}</h2>
      <p className={slab.status.state === "act" ? "bad" : undefined}>{storyOf(slab)}</p>
      <Tiles>
        <Tile isLead icon={<CircleDollarSign />} title="Per sq ft" value={dollars(stone.priceSqftCents)} />
        {slab.costCents !== undefined && <Tile icon={<Wallet />} title="We paid" value={wholeDollars(slab.costCents)} />}
      </Tiles>
      <Facts
        rows={[
          ["Stone", `${stone.kind}, ${stone.finish.toLowerCase()}`],
          ["Size", `${size(slab.widthIn, slab.heightIn)}, ${stone.thicknessCm} cm`],
          ["Area", `${sqft(slab.widthIn * slab.heightIn)} sq ft`],
          ["In the yard", `${slab.daysHere} days`],
          ...(slab.parentLot ? [["Cut from slab", slab.parentLot] as FactRow] : []),
        ]}
      />
      {hold && canHold && (
        <div className="slab-actions">
          <button className="btn" disabled={isSending} onClick={() => changeHold("release")}><Undo2 /> Release</button>
          <button className="btn btn-primary" disabled={isSending} onClick={() => changeHold("extend")}><CalendarPlus /> Extend</button>
        </div>
      )}
      {job && <div className="slab-actions"><Link className="btn btn-primary" href={`/admin/cuts/${job.id}`}><Scissors /> Open the cut plan</Link></div>}
      {slab.status.state === "free" && canHold && (
        <form className="slab-actions" onSubmit={placeHold}>
          <label className="field"><span>Customer</span><input name="customer" required minLength={2} autoComplete="off" /></label>
          <label className="field"><span>Email</span><input name="email" type="email" required autoComplete="off" /></label>
          <button className="btn btn-primary" disabled={isSending}><Hourglass /> Hold for 3 days</button>
        </form>
      )}
      {problem && <p className="bad" role="alert">{problem}</p>}
    </section>
  );
}
