"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { counterToQuery } from "@/lib/draft-counter";
import { SHAPE_INFO, type Counter } from "@/lib/layout";
import type { MatchResult } from "@/lib/match";
import { wholeDollars } from "@/lib/price";
import { CounterExtras, LengthField, ShapeButtons } from "../CounterFields";
import { KitchenView } from "./KitchenView";
import { useMatches } from "./useMatches";

type TryStoneProps = { initialCounter: Counter; initialResult: MatchResult };

const FIRST_STONE = "fusion";

/** The visitor's own counter in any stone that fits it today, with its price. */
export function TryStone({ initialCounter, initialResult }: TryStoneProps) {
  const { counter, result, draft, change, problem } = useMatches(initialCounter, initialResult);
  const [stoneId, setStoneId] = useState(useSearchParams().get("stone") ?? FIRST_STONE);
  const { matches } = result;
  const chosen = matches.find(({ stone }) => stone.id === stoneId) ?? matches[0];
  const query = counterToQuery(counter);

  // On a phone the row of stones is wider than the screen. It starts at the chosen one.
  const swatches = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const row = swatches.current;
    const pressed = row?.querySelector<HTMLElement>("[aria-pressed=true]");
    if (row && pressed) row.scrollLeft = pressed.offsetLeft - row.offsetLeft - (row.clientWidth - pressed.offsetWidth) / 2;
  }, []);

  // Coming back to this page should bring back the same kitchen.
  useEffect(() => {
    if (counter !== initialCounter || stoneId !== FIRST_STONE) window.history.replaceState(null, "", `/site?${query}&stone=${stoneId}`);
  }, [counter, initialCounter, stoneId, query]);

  return (
    <section className="try-stone">
      <div className="try-controls">
        <h1>See your counter in real stone</h1>
        <ShapeButtons counter={draft} onChange={change} />
        <details className="more">
          <summary>Depth, sink, cooktop</summary>
          <div className="counter-fields">
            <LengthField label={SHAPE_INFO[draft.shape].depthLabel} value={draft.depth} onChange={(depth) => change({ ...draft, depth })} />
            <CounterExtras counter={draft} onChange={change} />
          </div>
        </details>
        <div className="try-price" aria-live="polite">
          {problem && <p className="bad" role="alert">{problem}</p>}
          {chosen ? (
            <>
              <p className="total">{wholeDollars(chosen.best.totalCents)}<small>{chosen.stone.name}, installed</small></p>
              <Link className="btn btn-primary btn-large" href={`/stones/${chosen.best.lots[0]}?${query}`}>See the slab <ArrowRight /></Link>
            </>
          ) : (
            <p>No slab in the yard is large enough today. Try smaller sizes.</p>
          )}
        </div>
      </div>

      <div className="try-floor">
        <div className="try-stage"><KitchenView counter={counter} sheets={chosen?.best.sheets ?? []} stone={chosen?.stone} editing={{ draft, onChange: change }} /></div>
        <div ref={swatches} className="swatches" role="group" aria-label="Stone">
          {matches.map(({ stone, best }) => (
            <button key={stone.id} type="button" aria-label={`${stone.name}, ${wholeDollars(best.totalCents)}`} title={stone.name} aria-pressed={stone.id === chosen.stone.id} onClick={() => setStoneId(stone.id)}>
              {/* eslint-disable-next-line @next/next/no-img-element -- photographs are hot-linked, not processed by us */}
              <img src={stone.photo} alt="" />
              {wholeDollars(best.totalCents)}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
