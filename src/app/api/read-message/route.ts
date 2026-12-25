import { readMessage } from "@/lib/ai/read-message";
import { route } from "@/lib/http";
import { messageRequest } from "@/lib/requests";

export const POST = route({ body: messageRequest, permission: "manage-quotes", run: ({ message }) => readMessage(message) });
