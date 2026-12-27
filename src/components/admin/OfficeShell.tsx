"use client";

import { Globe, Layers } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/** `icon` is a rendered element, so a server component can pass the menu in. */
export type MenuItem = { href: string; label: string; icon: ReactNode; count?: number };

type OfficeShellProps = { menu: MenuItem[]; person: ReactNode; children: ReactNode };

/** The name of the shop and the person on top, the pages on a white rail. On a phone the rail is a row under the name. */
export function OfficeShell({ menu, person, children }: OfficeShellProps) {
  const path = usePathname();
  const isCurrent = (href: string) => (href === "/admin" ? path === href : path.startsWith(href));

  return (
    <div className="office">
      <header className="office-bar">
        <div className="brand"><i><Layers /></i>Ashby Stone</div>
        <Link className="public-link" href="/site"><Globe /> Public site</Link>
        {person}
      </header>
      <nav className="rail" aria-label="Office">
        {menu.map(({ href, label, icon, count }) => (
          <Link key={href} href={href} aria-current={isCurrent(href) ? "page" : undefined}>
            <i>{icon}{count ? <b>{count}</b> : null}</i>
            {label}
          </Link>
        ))}
      </nav>
      <main className="office-main"><div className="page">{children}</div></main>
    </div>
  );
}
