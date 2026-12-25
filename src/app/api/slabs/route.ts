import { addSlab } from "@/lib/actions";
import { route } from "@/lib/http";
import { slabRequest } from "@/lib/requests";

export const POST = route({ body: slabRequest, permission: "manage-slabs", run: addSlab });
