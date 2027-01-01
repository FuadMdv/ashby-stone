import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CutDesk } from "@/components/admin/CutDesk";
import { PageHead } from "@/components/ui";
import { shortDay } from "@/lib/clock";
import { can } from "@/lib/roles";
import { currentRole } from "@/lib/session";
import { findSlab, freeSlabs, loadYard, publicStone, stoneOf } from "@/lib/yard";
import "../cuts.css";

export const metadata: Metadata = { title: "Cut plan" };

export default async function CutsPage({ params }: { params: Promise<{ id?: string[] }> }) {
  const [{ id }, role, yard] = await Promise.all([params, currentRole(), loadYard()]);
  const waiting = yard.jobs.filter((job) => !job.doneOn).sort((a, b) => a.cutOn.localeCompare(b.cutOn));
  const done = yard.jobs.filter((job) => job.doneOn);
  const jobs = [...waiting, ...done];
  if (!id && !jobs.length) return <PageHead title="Nothing to cut" note="A quote becomes a job here once it is accepted." />;
  // The plain address opens the next job for the saw.
  const job = id ? jobs.find((j) => j.id === id[0]) : jobs[0];
  if (!job) notFound();

  const booked = job.lots.map((lot) => findSlab(yard, lot)!);
  const stone = stoneOf(yard, booked[0]);
  const others = job.doneOn ? [] : freeSlabs(yard).filter((slab) => slab.stoneId === stone.id);
  const slabs = [...booked, ...others].map(({ lot, widthIn, heightIn, isRemnant }) => ({ lot, widthIn, heightIn, isRemnant }));
  const racked = yard.slabs.filter((slab) => slab.parentLot && job.doneOn && job.lots.includes(slab.parentLot));

  return (
    <>
      <nav className="job-tabs" aria-label="Jobs for the saw">
        {jobs.map((j) => (
          <Link key={j.id} href={`/admin/cuts/${j.id}`} aria-current={j.id === job.id ? "page" : undefined}>
            <small>{j.doneOn ? "Cut" : shortDay(j.cutOn)}</small>
            {j.customer}
          </Link>
        ))}
      </nav>
      <CutDesk
        key={`${job.id}-${job.doneOn}`}
        job={job}
        stone={publicStone(stone)}
        slabs={slabs}
        fromRemnant={booked[0].isRemnant}
        costSqftCents={can(role, "see-cost") ? stone.costSqftCents : null}
        canCut={can(role, "confirm-cuts")}
        racked={racked.map(({ lot, widthIn, heightIn }) => ({ lot, widthIn, heightIn }))}
      />
    </>
  );
}
