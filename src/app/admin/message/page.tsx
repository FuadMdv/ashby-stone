import type { Metadata } from "next";
import { MessageDesk } from "@/components/admin/MessageDesk";
import { PageHead } from "@/components/ui";
import { EXAMPLE } from "@/lib/ai/example";
import { recordedDraft } from "@/lib/ai/read-message";
import { store } from "@/lib/data/store";
import { fillGaps } from "@/lib/draft-counter";
import { can } from "@/lib/roles";
import { currentRole, isDemo } from "@/lib/session";
import "./message.css";

export const metadata: Metadata = { title: "Read a message" };

export default async function MessagePage({ searchParams }: { searchParams: Promise<{ size?: string }> }) {
  const [{ size }, role] = await Promise.all([searchParams, currentRole()]);
  const canRead = can(role, "manage-quotes");
  // The home screen may already have the missing size.
  const typed = Number(size) || null;
  const hasKey = !!process.env.ANTHROPIC_API_KEY;
  const stones = await store.stones();
  const names = Object.fromEntries(stones.map(({ id, name }) => [id, name]));
  // The example opens already read, so the first thing on the page is what a reading gives.
  const draft = recordedDraft();
  const initialDraft = typed ? { ...draft, counters: draft.counters.map((counter) => fillGaps(counter, typed)), questions: [] } : draft;
  return (
    <>
      <PageHead title="Read a message" note="Claude finds the sizes, you check them, and the price comes from our own list." />
      {!canRead ? <p>Quotes are written by sales.</p>
        : isDemo() ? <MessageDesk example={EXAMPLE.message} note={hasKey ? null : "Claude is off right now, so this shows a saved reading of the example message."} stoneNames={names} initialDraft={initialDraft} />
        : <MessageDesk example="" note={hasKey ? null : "Claude is not connected yet, so enter the sizes by hand."} stoneNames={names} initialDraft={null} />}
    </>
  );
}
