import type { Metadata } from "next";
import { SlabsDesk } from "@/components/admin/SlabsDesk";
import { addDays, today } from "@/lib/clock";
import { can } from "@/lib/roles";
import { currentRole } from "@/lib/session";
import { loadYard, publicStone, slabRows } from "@/lib/yard";
import "./slabs.css";

export const metadata: Metadata = { title: "Slabs" };

export default async function SlabsPage() {
  const [role, yard] = await Promise.all([currentRole(), loadYard()]);
  // Lots that were cut long ago stay in the books, but nobody looks for them here.
  const recent = { ...yard, slabs: yard.slabs.filter((slab) => !slab.cutOn || slab.cutOn > addDays(today(), -14)) };
  return <SlabsDesk slabs={slabRows(recent, role)} allStones={yard.stones.map(publicStone)} canAdd={can(role, "manage-slabs")} />;
}
