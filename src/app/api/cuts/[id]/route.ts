import { updateCut } from "@/lib/actions";
import { route } from "@/lib/http";
import { cutRequest } from "@/lib/requests";

export const POST = route({
  body: cutRequest,
  permission: "confirm-cuts",
  run: async (body, { id }: { id: string }) => {
    const remnants = await updateCut(id, body);
    return { remnants: remnants.map(({ lot, widthIn, heightIn, rack }) => ({ lot, widthIn, heightIn, rack })) };
  },
});
