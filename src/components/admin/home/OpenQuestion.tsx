"use client";

import { ArrowRight, Ruler } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { fillGaps, withUsualSizes } from "@/lib/draft-counter";
import { layoutPieces, SHAPE_INFO } from "@/lib/layout";
import { priceJob, wholeDollars } from "@/lib/price";
import type { ReadMessage } from "@/lib/sales";
import { WidthRuler } from "./WidthRuler";

/** The one size the customer left out, on a ruler, and the price that follows it. */
export function OpenQuestion({ read }: { read: ReadMessage }) {
  const { sender, counters, stone, isRemnant, openLine } = read;
  const unknown = counters.find((counter) => counter.depth === null);
  const info = unknown && SHAPE_INFO[unknown.shape];
  const [width, setWidth] = useState<number | null>(null);
  const shown = width ?? info?.standardDepth ?? 0;

  const filled = counters.map((counter) => withUsualSizes(fillGaps(counter, shown)));
  const price = priceJob(layoutPieces(filled), stone, isRemnant);

  return (
    <section className="card question">
      <div>
        <h2><Ruler />{info ? `How ${info.depthLabel === "Width" ? "wide" : "deep"} is the ${info.name.toLowerCase()}?` : `${sender.name} is ready for a quote`}</h2>
        <p>{sender.name}, {sender.company}: “{openLine}”</p>
        {info && <WidthRuler value={shown} usual={info.standardDepth} label={`${info.name} ${info.depthLabel.toLowerCase()}`} onChange={setWidth} />}
      </div>
      <div className="question-price">
        <p>Quote in {stone.name}</p>
        <strong aria-live="polite">{price ? wholeDollars(price.totalCents) : "No price"}</strong>
        <Link className="btn btn-primary" href={`/admin/message?from=home${width ? `&size=${width}` : ""}`}>Open the quote <ArrowRight /></Link>
      </div>
    </section>
  );
}
