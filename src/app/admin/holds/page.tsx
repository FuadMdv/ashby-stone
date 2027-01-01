import type { Metadata } from "next";
import { HoldsDesk } from "@/components/admin/HoldsDesk";
import { PageHead } from "@/components/ui";
import { today } from "@/lib/clock";
import { HOLD_DAYS, LONGEST_HOLD_DAYS } from "@/lib/holds";
import { can } from "@/lib/roles";
import { currentRole } from "@/lib/session";
import { holdRows, loadYard } from "@/lib/yard";
import "./holds.css";

export const metadata: Metadata = { title: "Holds" };

export default async function HoldsPage() {
  const [role, yard] = await Promise.all([currentRole(), loadYard()]);
  const holds = holdRows(yard, role);
  const ending = holds.filter((hold) => hold.lastDay === today()).length;
  return (
    <>
      <PageHead
        title={ending ? `${ending} ${ending === 1 ? "hold ends" : "holds end"} today` : "No hold ends today"}
        note={`A hold lasts ${HOLD_DAYS} days and can be extended up to ${LONGEST_HOLD_DAYS} in all.`}
      />
      <HoldsDesk holds={holds} today={today()} canManage={can(role, "manage-holds")} />
    </>
  );
}
