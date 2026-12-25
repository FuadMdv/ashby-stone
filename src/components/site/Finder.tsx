"use client";

import { Pencil, SlidersHorizontal } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { counterToQuery } from "@/lib/draft-counter";
import { inches } from "@/lib/inches";
import { SHAPE_INFO, type Counter } from "@/lib/layout";
import type { MatchResult, StoneMatch } from "@/lib/match";
import { wholeDollars } from "@/lib/price";
import { CounterFields } from "../CounterFields";
import { Drawer } from "../Drawer";
import { SlabThumb } from "./SlabThumb";
import { useMatches } from "./useMatches";

type FinderProps = { initialCounter: Counter; initialResult: MatchResult };

/** Every stone that fits, side by side, with the counter drawn where it would be cut. */
export function Finder({ initialCounter, initialResult }: FinderProps) {
  const { counter, result, draft, change, problem } = useMatches(initialCounter, initialResult);
  const [isSizing, setIsSizing] = useState(false);
  const [isFiltering, setIsFiltering] = useState(false);
  const [kind, setKind] = useState("");
  const [color, setColor] = useState("");
  const [remnantsOnly, setRemnantsOnly] = useState(useSearchParams().get("remnants") === "1");
  const query = counterToQuery(counter);

  // The address keeps the sizes, so the list can be shared and comes back with the Back button.
  useEffect(() => {
    window.history.replaceState(null, "", `/find?${query}${remnantsOnly ? "&remnants=1" : ""}`);
  }, [query, remnantsOnly]);

  const shown = result.matches.filter(({ stone, best }) => (!kind || stone.kind === kind) && (!color || stone.color === color) && (!remnantsOnly || best.isRemnant));
  const slabs = shown.map(({ best }) => best.sheets[0]);
  const frame = { widthIn: Math.max(...slabs.map((slab) => slab.widthIn)), heightIn: Math.max(...slabs.map((slab) => slab.heightIn)) };
  const isFiltered = Boolean(kind || color || remnantsOnly);
  const showAll = () => {
    setKind("");
    setColor("");
    setRemnantsOnly(false);
  };

  return (
    <div className="finder">
      <div className="finder-head">
        <h1 aria-live="polite">{shown.length === 0 ? "Nothing fits" : `${shown.length} ${remnantsOnly ? "remnant" : "stone"}${shown.length === 1 ? " fits, for" : "s fit, from"} ${wholeDollars(shown[0].best.totalCents)}`}</h1>
        <div className="actions">
          <button type="button" className="btn btn-large" aria-label="Change sizes" onClick={() => setIsSizing(true)}><Pencil /> {SHAPE_INFO[counter.shape].name}, {counter.runs.map(inches).join(" × ")} in</button>
          <button type="button" className="btn btn-large" aria-expanded={isFiltering} onClick={() => setIsFiltering(!isFiltering)}><SlidersHorizontal /> Filter</button>
        </div>
      </div>

      {isFiltering && (
        <div className="finder-filters">
          <Choice label="Any material" options={result.matches.map(({ stone }) => stone.kind)} value={kind} onChange={setKind} />
          <Choice label="Any color" options={result.matches.map(({ stone }) => stone.color)} value={color} onChange={setColor} />
          <label className="check"><input type="checkbox" checked={remnantsOnly} onChange={(e) => setRemnantsOnly(e.target.checked)} /> Remnants only</label>
        </div>
      )}

      {shown.length === 0 && (
        <p className="finder-empty">{isFiltered && result.matches.length > 0 ? <button type="button" className="btn btn-large" onClick={showAll}>Show all {result.matches.length} stones that fit</button> : "No slab in the yard is large enough today. Try smaller sizes."}</p>
      )}
      <div className="finder-grid">{shown.map((match) => <StoneCard key={match.stone.id} match={match} inRemnants={remnantsOnly} frame={frame} query={query} />)}</div>

      {result.misses.length > 0 && (
        <details className="more">
          <summary>{result.misses.length} {result.misses.length === 1 ? "stone does" : "stones do"} not fit today</summary>
          <ul>{result.misses.map((miss) => <li key={miss.stoneName}><b>{miss.stoneName}</b> {miss.reason}</li>)}</ul>
        </details>
      )}

      {isSizing && (
        <Drawer title="Your counter" onClose={() => setIsSizing(false)}>
          <CounterFields counter={draft} onChange={change} />
          {problem && <p className="bad" role="alert">{problem}</p>}
        </Drawer>
      )}
    </div>
  );
}

type ChoiceProps = { label: string; options: string[]; value: string; onChange: (value: string) => void };

/** Offers only what is there. A choice made earlier stays in the list even when new sizes leave nothing for it. */
function Choice({ label, options, value, onChange }: ChoiceProps) {
  const offered = [...new Set(value ? [...options, value] : options)].sort();
  return (
    <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">{label}</option>
      {offered.map((option) => <option key={option}>{option}</option>)}
    </select>
  );
}

type StoneCardProps = { match: StoneMatch; /** The list shows nothing but remnants, so a card need not say it. */ inRemnants: boolean; frame: { widthIn: number; heightIn: number }; query: string };

function StoneCard({ match: { stone, best, fullSlabCents }, inRemnants, frame, query }: StoneCardProps) {
  return (
    <Link className="stone-card" href={`/stones/${best.lots[0]}?${query}`}>
      <SlabThumb sheet={best.sheets[0]} photo={stone.photo} frame={frame} />
      <b>{stone.name}</b>
      <span>{wholeDollars(best.totalCents)}</span>
      {best.lots.length > 1 && <small>Two slabs</small>}
      {fullSlabCents !== null && <small>{!inRemnants && "Remnant, "}{wholeDollars(fullSlabCents - best.totalCents)} less than a full slab</small>}
    </Link>
  );
}
