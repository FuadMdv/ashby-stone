"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { shortDay } from "@/lib/clock";
import { counterToQuery } from "@/lib/draft-counter";
import { size } from "@/lib/inches";
import type { Counter } from "@/lib/layout";
import type { LotOffer } from "@/lib/match";
import { wholeDollars } from "@/lib/price";
import { PriceTable } from "../PriceTable";
import { SlabDrawing } from "../SlabDrawing";
import { Facts, Segmented } from "../ui";
import { useSend } from "../useSend";
import { KitchenView } from "./KitchenView";

type View = "cut" | "kitchen" | "stone";

const VIEWS: { value: View; label: string }[] = [
  { value: "cut", label: "On the slab" },
  { value: "kitchen", label: "In my kitchen" },
  { value: "stone", label: "Just the stone" },
];

/** One slab with the visitor's own counter on it. */
export function StoneView({ offer, counter }: { offer: LotOffer; counter: Counter }) {
  const { stone, plan, price } = offer;
  const [view, setView] = useState<View>(plan ? "cut" : "stone");
  // Kept here and not in the form: once the slab is held it is no longer free, and the form goes away.
  const [heldUntil, setHeldUntil] = useState<string | null>(null);
  const query = counterToQuery(counter);
  const bare = { lot: offer.lot, widthIn: offer.widthIn, heightIn: offer.heightIn, placements: [], remnants: [] };

  return (
    <div className="stone-view">
      <Link className="back" href={`/find?${query}`}><ArrowLeft /> All stones that fit</Link>
      <div className="stone-view-head">
        <h1>{stone.name}</h1>
        {plan && <Segmented<View> label="Show" value={view} onChange={setView} options={VIEWS} />}
      </div>

      <div className="stone-view-body">
        <div className="stone-view-slab" data-view={view}>
          {view === "stone" && <SlabDrawing sheet={bare} pieces={[]} photo={stone.largePhoto} maxHeight={560} />}
          {view === "cut" && plan?.sheets.map((sheet) => <SlabDrawing key={sheet.lot} sheet={{ ...sheet, remnants: [] }} pieces={plan.pieces} photo={stone.largePhoto} maxHeight={560} />)}
          {view === "kitchen" && plan && <KitchenView counter={counter} sheets={plan.sheets} stone={stone} />}
        </div>

        <aside data-price={price ? true : undefined}>
          {price ? (
            <p className="total">{wholeDollars(price.totalCents)}<small>installed</small></p>
          ) : (
            <p className="stone-misfit">Your counter does not fit here. {offer.reason}</p>
          )}
          {heldUntil ? (
            <p className="good" role="status">Yours to think about until {shortDay(heldUntil)}. Nobody else can buy it before then.</p>
          ) : offer.isFree ? (
            <>
              {plan && <Link className="btn btn-primary btn-large" href={`/quote?lot=${offer.lot}&${query}`}>Request a quote</Link>}
              <HoldForm lot={offer.lot} onHeld={setHeldUntil} />
            </>
          ) : (
            <p>Someone else has this slab for now. <Link href={`/find?${query}`}>See what else fits</Link></p>
          )}
          <div className="stone-details">
            {price && (
              <details className="more">
                <summary>What the price includes</summary>
                <PriceTable price={price} />
              </details>
            )}
            <details className="more">
              <summary>About this {offer.isRemnant ? "remnant" : "slab"}</summary>
              <Facts
                rows={[
                  ["Lot", plan && plan.sheets.length > 1 ? plan.sheets.map((sheet) => sheet.lot).join(" and ") : offer.lot],
                  ["Size", size(offer.widthIn, offer.heightIn)],
                  ["Stone", `${stone.kind}, ${stone.finish.toLowerCase()}`],
                  ["Thickness", `${stone.thicknessCm} cm`],
                  ...(plan ? [["Seams in the counter", plan.seams] as [string, number]] : []),
                ]}
              />
            </details>
          </div>
        </aside>
      </div>
    </div>
  );
}

/** Keeps the slab for three days. Asks for a name only after the button is pressed. */
function HoldForm({ lot, onHeld }: { lot: string; onHeld: (lastDay: string) => void }) {
  const { send, isSending, problem } = useSend();
  const [isOpen, setIsOpen] = useState(false);

  const hold = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const held = await send<{ lastDay: string }>("POST", "/api/holds", { lot, customer: form.get("customer"), email: form.get("email") });
    if (held) onHeld(held.lastDay);
  };

  if (!isOpen) return <button type="button" className="btn btn-large" onClick={() => setIsOpen(true)}>Hold it for 3 days, free</button>;
  return (
    <form className="form" onSubmit={hold}>
      <label className="field"><span>Name</span><input name="customer" required minLength={2} autoComplete="name" autoFocus /></label>
      <label className="field"><span>Email</span><input name="email" type="email" required autoComplete="email" /></label>
      {problem && <p className="bad" role="alert">{problem}</p>}
      <button className="btn btn-large" disabled={isSending}>Hold for 3 days</button>
    </form>
  );
}
