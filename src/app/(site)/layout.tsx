import { Layers, Layers2, Puzzle, UserRound } from "lucide-react";
import Link from "next/link";
import { STONES } from "@/lib/data/stones";
import "./site.css";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  const photographers = [...new Set(STONES.map((stone) => stone.photographer))];
  return (
    <div className="site">
      <header className="site-head">
        <Link href="/site" className="site-name"><i><Layers /></i>Ashby Stone</Link>
        <nav>
          <Link href="/find"><Layers2 />All stones</Link>
          <Link href="/site#remnants"><Puzzle />Remnants</Link>
          <Link href="/admin" className="staff-link"><UserRound />Staff</Link>
        </nav>
      </header>
      <main>{children}</main>
      <footer className="site-foot">
        <p>Quarry Road, Eastgate. Monday to Saturday.</p>
        <details>
          <summary>About this site</summary>
          <p>Ashby Stone is a made-up company in a portfolio project. Photographs from Unsplash: {photographers.join(", ")}.</p>
        </details>
        <Link href="/admin">Staff</Link>
      </footer>
    </div>
  );
}
