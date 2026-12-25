import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { OpenQuestion } from "@/components/admin/home/OpenQuestion";
import { SalesDesk } from "@/components/admin/home/SalesDesk";
import { longDay, TODAY } from "@/lib/clock";
import { can, PEOPLE } from "@/lib/roles";
import { readContractorMessage, salesByWeek } from "@/lib/sales";
import { currentRole } from "@/lib/session";
import { loadYard } from "@/lib/yard";
import "./home.css";

export const metadata: Metadata = { title: "Home" };

/** Which customer should I answer first, and is money coming in? */
export default async function HomePage() {
  const [role, yard] = await Promise.all([currentRole(), loadYard()]);
  // The yard manager does not see quotes, so their day starts at the racks.
  if (!can(role, "manage-quotes")) redirect("/admin/yard");

  const sales = salesByWeek(yard);
  const read = readContractorMessage(yard);
  const isLargest = !!read && sales.waiting.every((quote) => quote.cents < read.cents);

  return (
    <>
      <header className="page-head">
        <div>
          <h1>Good morning, {PEOPLE[role].name.split(" ")[0]}</h1>
          <p>{longDay(TODAY)}{read && isLargest && `. ${read.sender.name} is waiting for the largest quote.`}</p>
        </div>
        <Link className="btn" href="/admin/message"><Plus /> New quote</Link>
      </header>
      <div className="home">
        {read && <OpenQuestion read={read} />}
        <SalesDesk {...sales} />
      </div>
    </>
  );
}
