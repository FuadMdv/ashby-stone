"use client";

import { ArrowLeft, Check, FilePlus2, MessageSquareText, Pencil, Search, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import type { MessageDraft } from "@/lib/ai/read-message";
import type { Draft, DraftCounter } from "@/lib/ai/reading";
import { finishCounter, questionsFor, standardCounter, withUsualSizes } from "@/lib/draft-counter";
import { SHAPE_INFO } from "@/lib/layout";
import type { MatchResult, StoneMatch } from "@/lib/match";
import { wholeDollars } from "@/lib/price";
import type { Message } from "@/lib/types";
import { CounterFields, LengthField } from "../CounterFields";
import { ShapePlan } from "../ShapePlan";
import { Segmented } from "../ui";
import { useSend } from "../useSend";
import { useWidth } from "../useWidth";
import { Findings } from "./Findings";

const isComplete = (counter: DraftCounter) => counter.depth !== null && counter.runs.every((run) => run !== null);

const firstGap = (counters: DraftCounter[]) => Math.max(0, counters.findIndex((counter) => !isComplete(counter)));

type MessageDeskProps = {
  /** Null for a message that somebody pastes. */
  message: Pick<Message, "id" | "sender" | "text"> | null;
  /** Where to go when this one needs no quote. */
  nextHref: string;
  /** What to know while Claude is off. */
  note: string | null;
  stoneNames: Record<string, string>;
  initialDraft: Draft | null;
};

export function MessageDesk({ message: saved, nextHref, note, stoneNames, initialDraft }: MessageDeskProps) {
  const { send, isSending, problem } = useSend();
  const router = useRouter();
  // The list behind the desk may change while somebody works, so the desk keeps the message it opened with.
  const [opened] = useState(saved);
  const [message, setMessage] = useState(opened?.text ?? "");
  const [draft, setDraft] = useState<Draft | null>(initialDraft);
  const [counters, setCounters] = useState<DraftCounter[]>(initialDraft?.counters ?? []);
  const [open, setOpen] = useState(() => firstGap(counters));
  const [isEditing, setIsEditing] = useState(false);
  const [offers, setOffers] = useState<StoneMatch[] | null>(null);
  const [chosen, setChosen] = useState<StoneMatch | null>(null);
  const [savedAs, setSavedAs] = useState<string | null>(null);

  const finished = counters.map(finishCounter);
  const ready = finished.flatMap((f) => ("counter" in f ? [f.counter] : []));
  const missing = finished.flatMap((f) => ("problem" in f ? [f.problem] : []))[0];

  const read = async () => {
    const answer = await send<MessageDraft>("POST", "/api/read-message", { message });
    if (!answer) return;
    setDraft(answer);
    setCounters(answer.counters);
    setOpen(firstGap(answer.counters));
    setIsEditing(false);
    setOffers(null);
    setSavedAs(null);
    if (answer.exampleMessage) setMessage(answer.exampleMessage);
  };
  const change = (counter: DraftCounter) => {
    setCounters(counters.map((old, i) => (i === open ? counter : old)));
    setOffers(null);
  };
  const findStones = async () => {
    const found = await send<MatchResult>("POST", "/api/match", { counters: ready });
    if (!found) return;
    // The stone the customer asked for comes first.
    const sorted = [...found.matches].sort((a, b) => Number(b.stone.id === draft?.stoneId) - Number(a.stone.id === draft?.stoneId));
    setOffers(sorted.slice(0, 4));
    setChosen(sorted[0] ?? null);
  };
  const saveQuote = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!chosen) return;
    const form = new FormData(e.currentTarget);
    const quote = await send<{ number: string }>("POST", "/api/quotes", {
      lot: chosen.best.lots[0], counters: ready, customer: form.get("customer"), email: form.get("email"), street: form.get("street"), measureOn: null, messageId: opened?.id,
    });
    if (quote) setSavedAs(quote.number);
  };
  const close = async () => {
    if (await send("PATCH", `/api/messages/${opened!.id}`, { action: "close" })) router.push(nextHref);
  };

  const counter = counters[open];
  const reading = draft && { counters, stoneName: draft.stoneId && stoneNames[draft.stoneId], notes: draft.notes };
  return (
    <div className="message-desk" data-read={draft ? true : undefined}>
      <section className="card card-body message-text">
        <h2>{opened ? [opened.sender.name, opened.sender.company].filter(Boolean).join(", ") : draft ? "Message" : "What did the contractor write?"}</h2>
        <textarea aria-label="Message" value={message} onChange={(e) => setMessage(e.target.value)} />
        <div className="message-actions">
          <button className={draft ? "btn" : "btn btn-primary"} disabled={isSending} onClick={read}><MessageSquareText /> {draft ? "Read again" : "Find the sizes"}</button>
          {opened && !savedAs && <button className="btn" disabled={isSending} onClick={close}><X /> No quote</button>}
        </div>
        {note && <p className="quiet">{note}</p>}
        {problem && <p className="bad" role="alert">{problem}</p>}
        {reading && <Findings reading={reading} />}
      </section>

      {draft && !counter && (
        <section className="card card-body">
          <h2>{questionsFor([])[0]}</h2>
          <p>The message does not say.</p>
          <button className="btn message-by-hand" onClick={() => { setCounters([standardCounter("l")]); setIsEditing(true); }}><Pencil /> Enter the sizes by hand</button>
        </section>
      )}

      {counter && !offers && (
        <section className="card card-body message-counter">
          <header>
            <CounterTitle counter={counter} asRead={draft?.counters[open]} />
            {counters.length > 1 && <Segmented label="Counter" value={String(open)} onChange={(i) => setOpen(Number(i))} options={counters.map(({ shape }, i) => ({ value: String(i), label: SHAPE_INFO[shape].name }))} />}
          </header>
          <CounterDrawing counter={counter} maxHeight={isEditing ? 240 : 420} />
          {isEditing && <CounterFields counter={counter} onChange={change} />}
          {missing && isComplete(counter) && <p className={counters.every(isComplete) ? "bad" : "quiet"}>{counters.every(isComplete) ? missing : "Another counter still lacks a size."}</p>}
          <footer>
            {!isEditing && <OpenSizes counter={counter} asRead={draft?.counters[open]} onChange={change} />}
            <button className="btn" onClick={() => setIsEditing(!isEditing)}>{isEditing ? <><Check /> Done</> : <><Pencil /> Change the counter</>}</button>
            <button className="btn btn-primary" disabled={!!missing || isSending} onClick={findStones}><Search /> Find stones that fit</button>
          </footer>
        </section>
      )}

      {offers && (
        <section className="card card-body">
          <header>
            <h2>{offers.length ? "Stones that fit" : "No stone in the yard fits these sizes"}</h2>
            {!savedAs && <button className="btn" onClick={() => setOffers(null)}><ArrowLeft /> Change the sizes</button>}
          </header>
          <div className="offers">
            {offers.map((offer) => (
              <button key={offer.stone.id} type="button" aria-pressed={offer === chosen} disabled={!!savedAs} onClick={() => setChosen(offer)}>
                <i style={{ backgroundImage: `url(${offer.stone.photo})` }} />
                <b>{offer.stone.name}</b>
                <strong>{wholeDollars(offer.best.totalCents)}</strong>
                <small>{offer.best.isRemnant ? "Remnant" : offer.best.lots.length > 1 ? "Two slabs" : "One slab"}, {offer.best.lots.join(" and ")}</small>
              </button>
            ))}
          </div>
          {savedAs ? (
            <p className="message-saved">Saved as <Link href={`/admin/quotes/${savedAs}`}>{savedAs}</Link>. Nothing was sent to the customer.</p>
          ) : chosen && (
            <form className="offer-form" onSubmit={saveQuote}>
              <label className="field"><span>Customer</span><input name="customer" required minLength={2} defaultValue={opened?.sender.name} /></label>
              <label className="field"><span>Email</span><input name="email" type="email" required defaultValue={opened?.sender.email ?? undefined} /></label>
              <label className="field"><span>Street and district</span><input name="street" required minLength={3} /></label>
              <button className="btn btn-primary" disabled={isSending}><FilePlus2 /> Save the quote</button>
            </form>
          )}
        </section>
      )}
    </div>
  );
}

type CounterProps = { counter: DraftCounter; /** The same counter as it was in the message, gaps included. */ asRead?: DraftCounter };

/** The question to ask the contractor, or the name of the counter when nothing is missing. */
function CounterTitle({ counter, asRead }: CounterProps) {
  const [question] = asRead?.shape === counter.shape ? questionsFor([asRead]) : [];
  if (!question) return <h2>{SHAPE_INFO[counter.shape].name}</h2>;
  const [ask, usual = ""] = question.split(/(?<=\?) /);
  return (
    <div>
      <h2>{ask}</h2>
      <p>Ask the contractor. {usual}</p>
    </div>
  );
}

/** Fields for the sizes the message left out. They stay while someone types, so the number can be corrected. */
function OpenSizes({ counter, asRead, onChange }: CounterProps & { onChange: (counter: DraftCounter) => void }) {
  const info = SHAPE_INFO[counter.shape];
  const gaps = asRead?.shape === counter.shape ? asRead : counter;
  return (
    <>
      {counter.runs.map((run, i) => (run === null || gaps.runs[i] === null) && (
        <LengthField key={i} label={info.runs[i].label} value={run} onChange={(value) => onChange({ ...counter, runs: counter.runs.map((old, n) => (n === i ? value : old)) })} />
      ))}
      {(counter.depth === null || gaps.depth === null) && <LengthField label={info.depthLabel} value={counter.depth} onChange={(depth) => onChange({ ...counter, depth })} />}
    </>
  );
}

/** The open counter from above. Until its sizes are known it is dashed. */
function CounterDrawing({ counter, maxHeight }: { counter: DraftCounter; maxHeight: number }) {
  const { box, width } = useWidth<HTMLDivElement>(700);
  return (
    <div className="message-plan" ref={box}>
      <ShapePlan {...withUsualSizes(counter)} width={width} height={Math.min(width * 0.62, maxHeight)} labelled open={{ runs: counter.runs.map((run) => run === null), depth: counter.depth === null }} />
    </div>
  );
}
