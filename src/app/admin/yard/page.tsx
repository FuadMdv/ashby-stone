import type { Metadata } from "next";
import { YardDesk } from "@/components/admin/YardDesk";
import { PageHead } from "@/components/ui";
import { can } from "@/lib/roles";
import { currentRole } from "@/lib/session";
import { loadYard, slabRows } from "@/lib/yard";
import "./yard.css";

export const metadata: Metadata = { title: "Yard" };

export default async function YardPage() {
  const [role, yard] = await Promise.all([currentRole(), loadYard()]);
  const slabs = slabRows(yard, role).filter((slab) => slab.status.state !== "gone");
  if (!slabs.length) return <PageHead title="Yard" note="The racks are empty. Add the first slab on the Slabs page." />;
  return <YardDesk slabs={slabs} canHold={can(role, "manage-holds")} />;
}
