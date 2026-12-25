"use client";

import { Layers, Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";

/** `icon` is a rendered element, so a server component can pass the menu in. */
export type MenuItem = { href: string; label: string; icon: ReactNode; count?: number };
export type MenuGroup = { title: string; items: MenuItem[] };

type OfficeShellProps = { menu: MenuGroup[]; person: ReactNode; children: ReactNode };

/** The menu on the left and the page. On a phone the same menu opens from a button on top. */
export function OfficeShell({ menu, person, children }: OfficeShellProps) {
  const path = usePathname();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const close = () => setIsMenuOpen(false);
  const isCurrent = (href: string) => (href === "/admin" ? path === href : path.startsWith(href));

  return (
    <div className="office">
      <aside className="side" data-open={isMenuOpen || undefined}>
        <div className="side-top">
          <Link href="/admin" className="brand" onClick={close}><i><Layers /></i>Ashby Stone</Link>
          <button className="btn menu-button" aria-expanded={isMenuOpen} aria-label={isMenuOpen ? "Close the menu" : "Open the menu"} onClick={() => setIsMenuOpen(!isMenuOpen)}>
            {isMenuOpen ? <X /> : <Menu />}
          </button>
        </div>
        <nav>
          {menu.map(({ title, items }) => (
            <section key={title}>
              <h2>{title}</h2>
              {items.map(({ href, label, icon, count }) => (
                <Link key={href} href={href} aria-current={isCurrent(href) ? "page" : undefined} onClick={close}>
                  {icon}
                  {label}
                  {count ? <span>{count}</span> : null}
                </Link>
              ))}
            </section>
          ))}
        </nav>
        {person}
      </aside>
      <main className="office-main"><div className="page">{children}</div></main>
    </div>
  );
}
