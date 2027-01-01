import { placeHold } from "@/lib/actions";
import { route } from "@/lib/http";
import { holdRequest } from "@/lib/requests";

export const POST = route({
  body: holdRequest,
  permission: "manage-holds",
  run: async (body) => {
    const { lot, lastDay } = await placeHold(body);
    return { lot, lastDay };
  },
});
