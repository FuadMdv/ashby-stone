import { requestQuote } from "@/lib/actions";
import { route } from "@/lib/http";
import { quoteRequest } from "@/lib/requests";

export const POST = route({
  body: quoteRequest,
  permission: "manage-quotes",
  run: async (body) => {
    const { number, price } = await requestQuote(body);
    return { number, totalCents: price.totalCents };
  },
});
