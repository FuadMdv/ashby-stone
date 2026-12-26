"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { fillGaps, withUsualSizes } from "@/lib/draft-counter";
import { layoutPieces, SHAPE_INFO } from "@/lib/layout";
import { priceJob, wholeDollars } from "@/lib/price";
import type { ReadMessage } from "@/lib/sales";
import { TopInStone, WidthSlider } from "./IslandSize";

/** The one size the customer left out, on the stone itself, and the price that follows it. */
export function OpenQuestion({ read }: { read: ReadMessage }) {
  const { sender, counters, stone, isRemnant, openLine } = read;
  const unknown = counters.find((counter) => counter.depth === null);
  const info = unknown && SHAPE_INFO[unknown.shape];
  const [width, setWidth] = useState<number | null>(null);
  const shown = width ?? info?.standardDepth ?? 0;

  const filled = counters.map((counter) => withUsualSizes(fillGaps(counter, shown)));
  const shownCounter = filled[unknown ? counters.indexOf(unknown) : 0];
  const price = priceJob(layoutPieces(filled), stone, isRemnant);

  return (
    <section className="card question">
      <TopInStone photoId={stone.photoId} name={stone.name} lengthIn={shownCounter.runs[0]} widthIn={shownCounter.depth} />
      <div className="question-side">
        <h2>{info ? `How ${info.depthLabel === "Width" ? "wide" : "deep"} is the ${info.name.toLowerCase()}?` : `${sender.name} is ready for a quote`}</h2>
        <p>{sender.name}, {sender.company}: “{openLine}”</p>
        {info && <WidthSlider value={shown} usual={info.standardDepth} label={`${info.name} ${info.depthLabel.toLowerCase()}`} onChange={setWidth} />}
        <div className="question-price">
          <p>Quote in {stone.name}<strong aria-live="polite">{price ? wholeDollars(price.totalCents) : "No price"}</strong></p>
          <Link className="btn btn-primary" href={width ? `/admin/message?size=${width}` : "/admin/message"}>Open the quote <ArrowRight /></Link>
        </div>
      </div>
    </section>
  );
}
