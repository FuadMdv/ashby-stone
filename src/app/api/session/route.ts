import { cookies } from "next/headers";
import { route } from "@/lib/http";
import { sessionRequest } from "@/lib/requests";
import { PERSON_COOKIE } from "@/lib/session";

export const POST = route({
  body: sessionRequest,
  run: async ({ role }) => {
    (await cookies()).set(PERSON_COOKIE, role, { httpOnly: true, sameSite: "lax", path: "/" });
  },
});
