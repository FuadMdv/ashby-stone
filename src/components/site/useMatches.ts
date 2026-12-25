import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import type { DraftCounter } from "@/lib/ai/reading";
import { counterFromQuery, counterToQuery, finishCounter } from "@/lib/draft-counter";
import type { Counter } from "@/lib/layout";
import type { MatchResult } from "@/lib/match";

/** Waits until someone stops typing before asking the yard again. */
const TYPING_PAUSE = 200;

/** The sizes a visitor is editing, and the stones that fit them. */
export function useMatches(initialCounter: Counter, initialResult: MatchResult) {
  // After the browser's Back button the page still holds its first sizes, but the address has the latest ones.
  const address = useSearchParams();
  const [asked, setAsked] = useState(() => (address.has("shape") ? counterFromQuery(Object.fromEntries(address)) : initialCounter));
  const [draft, setDraft] = useState<DraftCounter>(asked);
  // The answer stays together with the sizes it is for, so a drawing never mixes old pieces with new walls.
  const [answer, setAnswer] = useState({ counter: initialCounter, result: initialResult });
  const [problem, setProblem] = useState<string | null>(null);

  const change = (next: DraftCounter) => {
    setDraft(next);
    const finished = finishCounter(next);
    if ("problem" in finished) setProblem(finished.problem);
    else {
      setProblem(null);
      setAsked(finished.counter);
    }
  };

  useEffect(() => {
    if (counterToQuery(asked) === counterToQuery(answer.counter)) return;
    const stop = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const response = await fetch("/api/match", {
          method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ counters: [asked] }), signal: stop.signal,
        });
        const body = await response.json();
        if (response.ok) setAnswer({ counter: asked, result: body });
        else setProblem(body.error);
      } catch {
        if (!stop.signal.aborted) setProblem("There is no connection. Please try again.");
      }
    }, TYPING_PAUSE);
    return () => {
      clearTimeout(timer);
      stop.abort();
    };
  }, [asked, answer.counter]);

  return { ...answer, draft, change, problem };
}
