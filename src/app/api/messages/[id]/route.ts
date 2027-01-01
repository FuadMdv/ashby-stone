import { closeMessage } from "@/lib/actions";
import { route } from "@/lib/http";
import { messageChange } from "@/lib/requests";

export const PATCH = route({ body: messageChange, permission: "manage-quotes", run: (_, { id }: { id: string }) => closeMessage(id) });
