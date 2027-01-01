import { askModel } from "./ai/read-message";
import { checkReading, type Draft } from "./ai/reading";
import { mayCallClaude } from "./claude-limit";
import { today } from "./clock";
import { store } from "./data/store";
import type { IncomingEmail } from "./incoming-email";
import type { Message, Stone } from "./types";

/** What our own code accepts from the reading. Null when Claude has not read the message. */
export const draftOf = ({ text, reading }: Pick<Message, "text" | "reading">, stones: Stone[]): Draft | null => reading && checkReading(text, reading, stones);

/** Messages that still need a quote, the newest first. */
export const waitingMessages = (messages: Message[]) =>
  messages.filter(({ status }) => status === "Waiting").sort((a, b) => b.receivedOn.localeCompare(a.receivedOn) || Number(b.id.slice(2)) - Number(a.id.slice(2)));

/** Takes an email once. When Claude is away it still waits in the list, and a person reads it. */
export async function takeMessage({ messageId, from, name, text }: IncomingEmail): Promise<"added" | "already here"> {
  if ((await store.messages()).some(({ sourceId }) => sourceId === messageId)) return "already here";
  const reading = (await mayCallClaude())
    ? await askModel(text, await store.stones()).catch((error) => {
        console.error("Could not read a message", error);
        return null;
      })
    : null;
  const sender = { name: name || from, company: null, email: from };
  const isNew = await store.addMessage({ sourceId: messageId, sender, receivedOn: today(), text, reading, status: "Waiting" });
  return isNew ? "added" : "already here";
}
