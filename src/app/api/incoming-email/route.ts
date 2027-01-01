import { readIncomingEmail } from "@/lib/incoming-email";
import { takeMessage } from "@/lib/messages";

/** An email from the shop's mailbox. There is no session here: the signature is the key. */
export async function POST(request: Request) {
  const email = await readIncomingEmail(request);
  if (email instanceof Response) return email;
  try {
    return Response.json({ status: await takeMessage(email) });
  } catch (error) {
    console.error(error);
    return Response.json({ error: "Something went wrong" }, { status: 500 });
  }
}
