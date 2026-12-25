import { decideQuote } from "@/lib/actions";
import { route } from "@/lib/http";
import { quoteChange } from "@/lib/requests";

export const PATCH = route({
  body: quoteChange,
  permission: "manage-quotes",
  run: async ({ action }, { number }: { number: string }) => {
    const job = await decideQuote(number, action);
    return { jobId: job?.id ?? null };
  },
});
