"use client";

import { Check, Save, Scissors, RotateCcw } from "lucide-react";
import { useState } from "react";
import { shortDay } from "@/lib/clock";
import { size } from "@/lib/inches";
import type { Job } from "@/lib/types";
import type { PublicStone } from "@/lib/yard";
import { SlabDrawing } from "../SlabDrawing";
import { PageHead, Segmented } from "../ui";
import { useSend } from "../useSend";
import { PieceBar } from "./PieceBar";
import { useCutPlan } from "./useCutPlan";
import { WastePanel } from "./WastePanel";

type SlabChoice = { lot: string; widthIn: number; heightIn: number; isRemnant: boolean };

type CutDeskProps = {
  job: Job;
  stone: PublicStone;
  /** The booked slabs first, then every free one of the same stone. */
  slabs: SlabChoice[];
  fromRemnant: boolean;
  /** Null for a role that may not see cost. */
  costSqftCents: number | null;
  canCut: boolean;
  racked: { lot: string; widthIn: number; heightIn: number }[];
};

export function CutDesk({ job, stone, slabs, fromRemnant, costSqftCents, canCut, racked }: CutDeskProps) {
  const cut = useCutPlan(job, stone, slabs);
  const { send, isSending, problem: sendProblem } = useSend();
  const [selectedId, setSelectedId] = useState<string | null>(cut.plan.sheets[0].placements[0].pieceId);
  const [openLot, setOpenLot] = useState(job.lots[0]);
  const [isAsking, setIsAsking] = useState(false);

  const sheet = cut.plan.sheets.find((s) => s.lot === openLot) ?? cut.plan.sheets[0];
  const selected = cut.plan.pieces.find((piece) => piece.id === selectedId);
  const isDone = job.doneOn !== null;
  const slabIndex = cut.lots.indexOf(sheet.lot);
  const canChoose = !isDone && canCut && slabs.length > job.lots.length;
  const problem = cut.problem ?? cut.refusal ?? sendProblem;

  const submit = async (action: "save" | "confirm") => {
    const saved = await send("POST", `/api/cuts/${job.id}`, { action, lots: cut.lots, sizes: cut.sizes, moves: cut.moves });
    if (!saved || action === "confirm") setIsAsking(false);
  };

  return (
    <>
      <PageHead title={`${job.customer}, ${job.title.toLowerCase()}`} note={`${stone.name} ${stone.kind.toLowerCase()}, ${stone.thicknessCm} cm. ${isDone ? "Cut" : "To cut"} ${shortDay(job.doneOn ?? job.cutOn)}.`}>
        {!isDone && canCut && !isAsking && (
          <>
            {cut.isChanged && <button className="btn" disabled={isSending || !!cut.problem} onClick={() => submit("save")}><Save /> Save plan</button>}
            <button className="btn btn-primary" disabled={!!cut.problem} onClick={() => setIsAsking(true)}><Scissors /> Mark as cut</button>
          </>
        )}
        {isAsking && (
          <>
            <p className="cut-question">Is {cut.plan.sheets.map((s) => s.lot).join(" and ")} cut? This cannot be undone.</p>
            <button className="btn" onClick={() => setIsAsking(false)}>Not yet</button>
            <button className="btn btn-primary" disabled={isSending} onClick={() => submit("confirm")}><Check /> Yes, it is cut</button>
          </>
        )}
      </PageHead>

      {racked.length > 0 && <p className="cut-done">The leftover is back on rack F: {racked.map((r) => `${r.lot}, ${size(r.widthIn, r.heightIn)}`).join("; ")}.</p>}

      <div className="fill cut-desk">
        <section className="card card-body">
          <header>
            <h2>Slab {sheet.lot}{!canChoose && `, ${size(sheet.widthIn, sheet.heightIn)}`}</h2>
            <div className="cut-tools">
              {cut.plan.sheets.length > 1 && <Segmented label="Slab" value={sheet.lot} onChange={setOpenLot} options={cut.plan.sheets.map((s) => ({ value: s.lot, label: s.lot }))} />}
              {canChoose && (
                <label className="slab-choice">
                  Cut from
                  <select value={sheet.lot} onChange={(e) => { cut.chooseSlab(slabIndex, e.target.value); setOpenLot(e.target.value); }}>
                    {slabs.filter((s) => s.lot === sheet.lot || !cut.lots.includes(s.lot)).map((s) => (
                      <option key={s.lot} value={s.lot}>{s.lot}, {size(s.widthIn, s.heightIn)}</option>
                    ))}
                  </select>
                </label>
              )}
            </div>
          </header>
          <SlabDrawing
            sheet={sheet}
            pieces={cut.plan.pieces}
            photo={stone.largePhoto}
            maxHeight={460}
            editing={isDone || !canCut ? undefined : { selectedId, onSelect: setSelectedId, onDrag: cut.drag, onDrop: cut.drop, dragged: cut.dragged }}
          />
          <div className="cut-foot">
            <p className={problem ? "bad" : "quiet"} role="status">
              {problem ?? (isDone ? "This is how the slab was cut." : "Drag a piece to another place. Leftover and waste follow.")}
            </p>
            {cut.moves && <button className="btn" onClick={cut.startOver}><RotateCcw /> Best plan</button>}
          </div>
          {selected && !isDone && <PieceBar key={selected.id} piece={selected} cut={cut} canEdit={canCut} isVeined={stone.veined} onSend={setOpenLot} />}
        </section>

        <WastePanel plan={cut.plan} best={cut.moves ? cut.best : null} pieces={cut.pieces} stone={stone} fromRemnant={fromRemnant} costSqftCents={costSqftCents} />
      </div>
    </>
  );
}
