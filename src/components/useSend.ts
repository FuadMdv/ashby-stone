"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

/** Sends a change to the API, keeps the problem in words, and reloads the screen's data when it worked. */
export function useSend() {
  const router = useRouter();
  const [isSending, setIsSending] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  async function send<T>(method: "POST" | "PATCH", url: string, body: unknown): Promise<T | null> {
    setIsSending(true);
    setProblem(null);
    try {
      const response = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const answer = await response.json();
      if (!response.ok) {
        setProblem(answer.error);
        return null;
      }
      router.refresh();
      return answer as T;
    } catch {
      setProblem("There is no connection. Please try again.");
      return null;
    } finally {
      setIsSending(false);
    }
  }
  return { send, isSending, problem };
}
