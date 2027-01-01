import type { Metadata } from "next";
import { MessageDesk } from "@/components/admin/MessageDesk";
import { MessageTabs } from "@/components/admin/MessageTabs";
import { PageHead } from "@/components/ui";
import type { Draft } from "@/lib/ai/reading";
import { store } from "@/lib/data/store";
import { fillGaps } from "@/lib/draft-counter";
import { draftOf, waitingMessages } from "@/lib/messages";
import { can } from "@/lib/roles";
import { currentRole, isDemo } from "@/lib/session";
import "./message.css";

export const metadata: Metadata = { title: "Messages" };

function whatIsMissing(draft: Draft | null) {
  if (!draft) return "Not read yet";
  const gaps = draft.questions.length;
  return gaps === 0 ? "Ready for a quote" : gaps === 1 ? "One size is missing" : `${gaps} sizes are missing`;
}

export default async function MessagePage({ searchParams }: { searchParams: Promise<{ id?: string; size?: string }> }) {
  const [{ id, size }, role, stones, messages] = await Promise.all([searchParams, currentRole(), store.stones(), store.messages()]);
  if (!can(role, "manage-quotes")) return <><PageHead title="Messages" /><p>Quotes are written by sales.</p></>;

  const waiting = waitingMessages(messages);
  // A message stays open after its quote is saved, so the person sees that it worked.
  const message = id ? messages.find((item) => item.id === id) : waiting[0];
  const draft = message ? draftOf(message, stones) : null;
  // The home screen may already have the missing size.
  const typed = Number(size) || null;
  const initialDraft = draft && typed ? { ...draft, counters: draft.counters.map((counter) => fillGaps(counter, typed)), questions: [] } : draft;
  const next = waiting.find((item) => item.id !== message?.id);
  const isOff = !process.env.ANTHROPIC_API_KEY;
  const note = !isOff ? null : isDemo() ? "Claude is off right now, so this is a saved reading." : "Claude is not connected yet, so enter the sizes by hand.";

  return (
    <>
      <PageHead title="Messages" note="Claude finds the sizes, you check them, and the price comes from our own list." />
      <MessageTabs open={message?.id ?? null} tabs={waiting.map((item) => ({ id: item.id, name: item.sender.name, note: whatIsMissing(draftOf(item, stones)) }))} />
      <MessageDesk
        // Without an id in the address the desk keeps its message when the list behind it changes.
        key={id ?? "first"}
        message={message ? { id: message.id, sender: message.sender, text: message.text } : null}
        nextHref={`/admin/message?id=${next?.id ?? "new"}`}
        note={message && !draft && !isOff ? null : note}
        stoneNames={Object.fromEntries(stones.map(({ id, name }) => [id, name]))}
        initialDraft={initialDraft}
      />
    </>
  );
}
