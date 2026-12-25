import { NextResponse } from "next/server";
import type { z } from "zod";
import { ActionError } from "./actions";
import type { Permission } from "./roles";
import { isAllowed } from "./session";

const refuse = (status: number, error: string) => NextResponse.json({ error }, { status });

type Options<Body, Params> = {
  body: z.ZodType<Body>;
  /** Leave out only for what the public site may do. */
  permission?: Permission;
  run: (body: Body, params: Params) => Promise<unknown>;
};

/** One way through for every request: check the person, check the body, run the rule, answer in JSON. */
export function route<Body, Params = Record<string, never>>({ body, permission, run }: Options<Body, Params>) {
  return async (request: Request, context: { params: Promise<Params> }) => {
    if (permission && !(await isAllowed(permission))) return refuse(403, "Your role cannot do this.");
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
