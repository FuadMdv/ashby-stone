import { NextResponse } from "next/server";
import type { z } from "zod";
import { ActionError } from "./actions";
import { can, type Permission } from "./roles";
import { signedInPerson } from "./session";

const refuse = (status: number, error: string) => NextResponse.json({ error }, { status });

type Options<Body, Params> = {
  body: z.ZodType<Body>;
  /** Leave out only for what everybody in the shop may do. */
  permission?: Permission;
  run: (body: Body, params: Params) => Promise<unknown>;
};

/** One way through for every request: check the person, check the body, run the rule, answer in JSON. */
export function route<Body, Params = Record<string, never>>({ body, permission, run }: Options<Body, Params>) {
  return async (request: Request, context: { params: Promise<Params> }) => {
    const person = await signedInPerson();
    if (!person) return refuse(401, "Sign in first.");
    if (permission && !can(person.role, permission)) return refuse(403, "Your role cannot do this.");
    const parsed = body.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return refuse(400, parsed.error.issues[0].message);
    try {
      return NextResponse.json((await run(parsed.data, await context.params)) ?? { ok: true });
    } catch (error) {
      if (error instanceof ActionError) return refuse(error.status, error.message);
      console.error(error);
      return refuse(500, "Something went wrong on our side. Please try again.");
    }
  };
}
