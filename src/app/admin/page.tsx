import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { DayTiles } from "@/components/admin/home/DayTiles";
import { OpenQuestion } from "@/components/admin/home/OpenQuestion";
import { SalesDesk } from "@/components/admin/home/SalesDesk";
import { WaitingMoney } from "@/components/admin/home/WaitingMoney";
import { greeting, longDay, today } from "@/lib/clock";
import { can } from "@/lib/roles";
import { dayFigures, quoteRows, readContractorMessage, salesByWeek } from "@/lib/sales";
import { currentPerson, isDemo } from "@/lib/session";
import { loadYard } from "@/lib/yard";
import "./home.css";

export const metadata: Metadata = { title: "Home" };

/** Which customer should I answer first, and is money coming in? */
export default async function HomePage() {
  const [{ name, role }, yard] = await Promise.all([currentPerson(), loadYard()]);
  // The yard manager does not see quotes, so their day starts at the racks.
  if (!can(role, "manage-quotes")) redirect("/admin/yard");

  const { weeks, all, waiting } = salesByWeek(yard);
  // The saved message is an example, so a real shop does not see it.
  const read = isDemo() ? readContractorMessage(yard) : null;
  const isLargest = !!read && waiting.every((quote) => quote.cents < read.cents);

  return (
    <>
      <header className="page-head">
        <div>
          <h1>{greeting()}, {name.split(" ")[0]}</h1>
          <p>{longDay(today())}{read && isLargest && `. ${read.sender.name} is waiting for the largest quote.`}</p>
        </div>
      </header>
      <div className="home">
        <WaitingMoney cents={all.waitingCents} quotes={waiting} />
        <DayTiles figures={dayFigures(yard, weeks)} />
        {read && <OpenQuestion read={read} />}
        <SalesDesk weeks={weeks} all={all} quotes={quoteRows(yard)} />
      </div>
    </>
  );
}
