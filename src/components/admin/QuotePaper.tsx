"use client";

import { ArrowLeft, Check, CircleDollarSign, Scissors, X } from "lucide-react";
import Link from "next/link";
import { monthDay, shortDay } from "@/lib/clock";
import type { CutPlan } from "@/lib/fit";
import { size } from "@/lib/inches";
import { wholeDollars } from "@/lib/price";
import type { Quote } from "@/lib/types";
import type { PublicStone } from "@/lib/yard";
import { PriceTable } from "../PriceTable";
import { SlabDrawing } from "../SlabDrawing";
import { Facts, PageHead } from "../ui";
import { useSend } from "../useSend";
import { Tile, Tiles } from "./Tiles";

type QuotePaperProps = {
  quote: Pick<Quote, "number" | "customer" | "email" | "street" | "status" | "measureOn" | "createdOn" | "price">;
  stone: PublicStone;
  plan: CutPlan | null;
  jobId: string | null;
};

const STATUS_WORDS = { New: "Waits for an answer", Accepted: "Won", Closed: "Not won" };

/** One quote: the price line by line like a bill, and beside it the pieces on their slab. */
export function QuotePaper({ quote, stone, plan, jobId }: QuotePaperProps) {
  const { send, isSending, problem } = useSend();
  const decide = (action: "accept" | "close") => send("PATCH", `/api/quotes/${quote.number}`, { action });

  return (
    <>
      <PageHead title={quote.customer} note={`${quote.number}, written ${monthDay(quote.createdOn)}`}>
        <Link className="btn" href="/admin/quotes"><ArrowLeft /> All quotes</Link>
        {quote.status === "New" && (
          <>
            <button className="btn" disabled={isSending} onClick={() => decide("close")}><X /> Close</button>
            <button className="btn btn-primary" disabled={isSending} onClick={() => decide("accept")}><Check /> Accept and plan the cut</button>
          </>
        )}
        {jobId && <Link className="btn btn-primary" href={`/admin/cuts/${jobId}`}><Scissors /> Open the cut plan</Link>}
      </PageHead>
      {problem && <p className="bad quote-problem" role="alert">{problem}</p>}

      <div className="quote-paper">
        <div className="quote-bill">
          <Tiles>
            <Tile isLead icon={<CircleDollarSign />} title="Total, installed" value={wholeDollars(quote.price.totalCents)}>{STATUS_WORDS[quote.status]}</Tile>
          </Tiles>
          <section className="card card-body">
            <h2>What it is made of</h2>
            <PriceTable price={quote.price} />
          </section>
        </div>
        <section className="tray quote-sheet">
          <header>
            <h2>{stone.name}</h2>
            <p>{plan?.sheets.map((sheet) => `Lot ${sheet.lot}, ${size(sheet.widthIn, sheet.heightIn)}`).join("; ")}</p>
          </header>
          {plan?.sheets.map((sheet) => (
            <div key={sheet.lot} className="quote-slab">
              <SlabDrawing sheet={sheet} pieces={plan.pieces} photo={stone.largePhoto} maxHeight={plan.sheets.length > 1 ? 204 : 440} />
            </div>
          ))}
          <Facts rows={[["Measure", quote.measureOn ? shortDay(quote.measureOn) : "No date yet"], ["Address", quote.street], ["Email", quote.email]]} />
        </section>
      </div>
    </>
  );
}
