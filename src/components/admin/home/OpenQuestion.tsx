"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { fillGaps, questionsFor, withUsualSizes } from "@/lib/draft-counter";
import { layoutPieces, SHAPE_INFO } from "@/lib/layout";
import { priceJob, wholeDollars } from "@/lib/price";
import type { ReadMessage } from "@/lib/sales";
import { TopInStone, WidthSlider } from "./IslandSize";

/** The one size the customer left out, on the stone itself, and the price that follows it. */
export function OpenQuestion({ read }: { read: ReadMessage }) {
  const { id, sender, counters, stone, isRemnant, openLine } = read;
  const unknown = counters.find((counter) => counter.depth === null);
  const info = unknown && SHAPE_INFO[unknown.shape];
  const [width, setWidth] = useState<number | null>(null);
  const shown = width ?? info?.standardDepth ?? 0;

  const filled = counters.map((counter) => withUsualSizes(fillGaps(counter, shown)));
  const shownCounter = filled[unknown ? counters.indexOf(unknown) : 0];
  const price = priceJob(layoutPieces(filled), stone, isRemnant);

  return (
    <section className="card question">
      <h2>{info ? `How ${info.depthLabel === "Width" ? "wide" : "deep"} is the ${info.name.toLowerCase()}?` : questionsFor(counters)[0] ?? `${sender.name} is ready for a quote`}</h2>
      <p>{[sender.name, sender.company].filter(Boolean).join(", ")}: “{openLine}”</p>
      <TopInStone photoId={stone.photoId} name={stone.name} lengthIn={shownCounter.runs[0]} widthIn={shownCounter.depth} />
      {info && <WidthSlider value={shown} usual={info.standardDepth} label={`${info.name} ${info.depthLabel.toLowerCase()}`} onChange={setWidth} />}
      <footer>
        <p><strong aria-live="polite">{price ? wholeDollars(price.totalCents) : "No price"}</strong>in {stone.name}</p>
        <Link className="btn btn-primary" href={`/admin/message?id=${id}${width ? `&size=${width}` : ""}`}>Open <ArrowRight /></Link>
      </footer>
    </section>
  );
}
