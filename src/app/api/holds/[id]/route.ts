import { changeHold } from "@/lib/actions";
import { route } from "@/lib/http";
import { holdChange } from "@/lib/requests";

export const PATCH = route({
  body: holdChange,
  permission: "manage-holds",
  run: ({ action }, { id }: { id: string }) => changeHold(id, action),
});
