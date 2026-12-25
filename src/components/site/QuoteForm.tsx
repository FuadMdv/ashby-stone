"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { counterToQuery } from "@/lib/draft-counter";
import type { CutPlan } from "@/lib/fit";
import { inches } from "@/lib/inches";
import { SHAPE_INFO, type Counter } from "@/lib/layout";
import type { LotOffer } from "@/lib/match";
import { wholeDollars } from "@/lib/price";
import type { Price } from "@/lib/types";
import { useSend } from "../useSend";
import { KitchenView } from "./KitchenView";

/** An offer whose pieces fit. */
type FittingOffer = LotOffer & { plan: CutPlan; price: Price };

type QuoteFormProps = { offer: FittingOffer; counter: Counter; days: { value: string; label: string }[] };

/** Who asks, and where. The kitchen stays in view, so it is clear what is asked for. */
export function QuoteForm({ offer, counter, days }: QuoteFormProps) {
  const { send, isSending, problem } = useSend();
  const [saved, setSaved] = useState<{ number: string } | null>(null);
  const { stone, plan, price } = offer;

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setSaved(await send("POST", "/api/quotes", {
      lot: offer.lot, counters: [counter], customer: form.get("customer"), email: form.get("email"), street: form.get("street"), measureOn: form.get("measureOn") || null,
    }));
  };

  const query = counterToQuery(counter);
  const slabPage = `/stones/${offer.lot}?${query}`;

  return (
    <div className="quote-page">
      <section>
        <Link className="back" href={slabPage}><ArrowLeft /> Back to the slab</Link>
        {saved ? (
          <>
            <h1>We have your request</h1>
            <p>Number {saved.number}. The office checks the sizes with you before anything is cut.</p>
            <p>Your slab is still for sale until you accept the quote.</p>
            <Link className="btn btn-large" href={slabPage}>Hold the slab for 3 days</Link>
          </>
        ) : (
          <>
            <h1>Request a quote</h1>
            <form className="form" onSubmit={submit}>
              <label className="field"><span>Name</span><input name="customer" required minLength={2} autoComplete="off" /></label>
              <label className="field"><span>Email</span><input name="email" type="email" required autoComplete="off" /></label>
              <label className="field"><span>Street and district</span><input name="street" required minLength={3} /></label>
              <label className="field">
                <span>When may we measure?</span>
                <select name="measureOn">
                  <option value="">I will decide later</option>
                  {days.map((day) => <option key={day.value} value={day.value}>{day.label}</option>)}
                </select>
              </label>
              <p className="quiet">This is a demo. Please use a made-up name and email.</p>
              {problem && <p className="bad" role="alert">{problem}</p>}
              <button className="btn btn-primary btn-large" disabled={isSending}>Send the request</button>
            </form>
          </>
        )}
      </section>
      <aside>
        <KitchenView counter={counter} sheets={plan.sheets} stone={stone} />
        <div className="quote-sum">
          <p>{stone.name}<small>{SHAPE_INFO[counter.shape].name}, {counter.runs.map(inches).join(" × ")} in</small></p>
          <p className="total">{wholeDollars(price.totalCents)}<small>installed</small></p>
        </div>
      </aside>
    </div>
  );
}
