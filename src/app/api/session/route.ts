import { route } from "@/lib/http";
import { sessionRequest } from "@/lib/requests";
import { switchPerson } from "@/lib/session";

export const POST = route({ body: sessionRequest, run: ({ role }) => switchPerson(role) });
