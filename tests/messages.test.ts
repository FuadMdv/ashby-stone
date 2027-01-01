import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/incoming-email/route";
import { readMessage } from "@/lib/ai/read-message";
import { MESSAGES } from "@/lib/data/messages";
import { STONES } from "@/lib/data/stones";
import { store } from "@/lib/data/store";
import { signatureOf } from "@/lib/incoming-email";
import { draftOf, waitingMessages } from "@/lib/messages";

const SECRET = "a secret for this test";
beforeEach(() => void vi.stubEnv("INCOMING_EMAIL_SECRET", SECRET).stubEnv("ANTHROPIC_API_KEY", "a key for this test"));
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

/** What the API would send back. The SDK, the schema and our checks are the real ones. */
const claudeAnswers = (answer: unknown) =>
  vi.spyOn(globalThis, "fetch").mockImplementation(async () =>
    Response.json({ id: "msg_1", type: "message", role: "assistant", model: "claude-opus-5-6", stop_reason: "end_turn", content: [{ type: "text", text: JSON.stringify(answer) }], usage: { input_tokens: 1, output_tokens: 1 } }),
  );
function send(email: object, secret = SECRET) {
  const [body, timestamp] = [JSON.stringify(email), String(Math.floor(Date.now() / 1000))];
  return POST(new Request("http://localhost/", { method: "POST", body, headers: { "x-timestamp": timestamp, "x-signature": signatureOf(secret, timestamp, body) } }));
}
const EMAIL = { messageId: "<7@mail.example>", from: "buyer@mail.example", name: "Test Buyer", text: "Island 7 ft by 42 inches in Luna Pearl, please." };
const length = (inches: number, words: string) => ({ inches, words });

describe("a message from the mailbox", () => {
  it("is read, checked by our code and taken once", async () => {
    // The second length is wrong on purpose: 42 inches are not 48.
    claudeAnswers({ counters: [{ shape: "island", runs: [length(84, "7 ft")], depth: length(48, "42 inches"), backsplash: false, sinks: 0, cooktops: 0 }], stoneId: "luna", notes: [] });
    expect(await (await send(EMAIL)).json()).toEqual({ status: "added" });
    expect(await (await send(EMAIL)).json()).toEqual({ status: "already here" });
    const [newest] = waitingMessages(await store.messages());
    expect(newest).toMatchObject({ sender: { name: "Test Buyer", email: "buyer@mail.example" }, status: "Waiting" });
    expect(draftOf(newest, STONES)).toMatchObject({ stoneId: "luna", counters: [{ runs: [84], depth: null }], questions: ["How wide is the island? Most are 38 in."] });
  });

  it("still waits in the list when Claude is away", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    claudeAnswers("no reading");
    expect(await (await send({ ...EMAIL, messageId: "<8@mail.example>" })).json()).toEqual({ status: "added" });
    expect(waitingMessages(await store.messages())[0].reading).toBeNull();
  });

  it("needs the secret", async () => {
    expect((await send(EMAIL, "another secret")).status).toBe(401);
    vi.stubEnv("INCOMING_EMAIL_SECRET", "");
    expect((await send(EMAIL)).status).toBe(404);
  });
});

describe("the example messages", () => {
  it("lack exactly what they leave out", () => {
    expect(MESSAGES.map((message) => draftOf(message, STONES)!.questions)).toEqual([["How long is wall B of the galley?"], [], ["How wide is the island? Most are 38 in."]]);
  });

  it("keep their own reading without a key", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "");
    expect(await readMessage(MESSAGES[1].text)).toMatchObject({ counters: [{ shape: "vanity", runs: [49], depth: 22.5 }], exampleMessage: null });
  });
});
