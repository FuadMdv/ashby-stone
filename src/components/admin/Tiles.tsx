import Link from "next/link";
import type { ReactNode } from "react";

/** Figures on a gray tray. On a wide screen a row holds all of them, otherwise they stand two by two. */
export function Tiles({ isRow, children }: { isRow?: boolean; children: ReactNode }) {
  return <section className="tiles" data-row={isRow || undefined}>{children}</section>;
}

type TileProps = {
  icon: ReactNode;
  title: string;
  value: ReactNode;
  children?: ReactNode;
  /** The green one. There is one on a tray. */
  isLead?: boolean;
  /** Opens a page. */
  href?: string;
  /** Changes what the page shows. */
  onClick?: () => void;
};

export function Tile({ icon, title, value, children, isLead, href, onClick }: TileProps) {
  const lead = isLead || undefined;
  const body = (
    <>
      <span>{title}<i>{icon}</i></span>
      <strong>{value}</strong>
      {children && <small>{children}</small>}
    </>
  );
  if (href) return <Link href={href} data-lead={lead}>{body}</Link>;
  if (onClick) return <button type="button" aria-pressed={Boolean(isLead)} data-lead={lead} onClick={onClick}>{body}</button>;
  return <div data-lead={lead}>{body}</div>;
}
