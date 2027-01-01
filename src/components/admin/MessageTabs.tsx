import { ClipboardPaste } from "lucide-react";
import Link from "next/link";
import { Initials } from "./Initials";

export type MessageTab = { id: string; name: string; /** What the message still lacks. */ note: string };

/** Who waits for a quote. The last tab is for a message that came by phone or chat. */
export function MessageTabs({ tabs, open }: { tabs: MessageTab[]; open: string | null }) {
  return (
    <nav className="message-tabs" aria-label="Messages">
      {tabs.map(({ id, name, note }) => (
        <Link key={id} href={`/admin/message?id=${id}`} aria-current={id === open ? "page" : undefined}>
          <Initials name={name} />
          <span><b>{name}</b><small>{note}</small></span>
        </Link>
      ))}
      <Link href="/admin/message?id=new" aria-current={open === null ? "page" : undefined}>
        <i className="initials"><ClipboardPaste /></i>
        <span><b>Paste a message</b><small>From a chat or a call</small></span>
      </Link>
    </nav>
  );
}
