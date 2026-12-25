"use client";

import { Plus } from "lucide-react";
import type { FormEvent } from "react";
import type { PublicStone } from "@/lib/yard";
import { Drawer } from "../Drawer";
import { useSend } from "../useSend";

const RACKS = ["A", "B", "C", "D", "E"];

/** A slab that has just come off the truck. */
export function AddSlab({ stones, onClose }: { stones: PublicStone[]; onClose: () => void }) {
  const { send, isSending, problem } = useSend();

  const add = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const added = await send("POST", "/api/slabs", {
      lot: form.get("lot"),
      stoneId: form.get("stoneId"),
      widthIn: Number(form.get("widthIn")),
      heightIn: Number(form.get("heightIn")),
      rack: form.get("rack"),
    });
    if (added) onClose();
  };

  return (
    <Drawer title="Add a slab" onClose={onClose}>
      <form className="form" onSubmit={add}>
        <label className="field"><span>Lot number, four digits</span><input name="lot" required pattern="\d{4}" inputMode="numeric" /></label>
        <label className="field"><span>Stone</span><select name="stoneId">{stones.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
        <div className="lengths">
          <label className="field"><span>Length, in</span><input name="widthIn" type="number" step="0.25" min={40} max={140} required /></label>
          <label className="field"><span>Height, in</span><input name="heightIn" type="number" step="0.25" min={30} max={90} required /></label>
        </div>
        <label className="field"><span>Rack</span><select name="rack">{RACKS.map((rack) => <option key={rack}>{rack}</option>)}</select></label>
        {problem && <p className="bad" role="alert">{problem}</p>}
        <button className="btn btn-primary" disabled={isSending}><Plus /> Put it on the rack</button>
      </form>
    </Drawer>
  );
}
