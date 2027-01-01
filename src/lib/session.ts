import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { companyDatabase } from "@/company/database";
import { signedInStaff } from "@/company/session";
import { PEOPLE, ROLES, type Role } from "./roles";

/*
 * A shop with its own database signs in with an email and a password. The public demo has no accounts: there a cookie
 * names one of three example people, so that a visitor can try every role.
 */
const PERSON_COOKIE = "ashby-person";

export type Person = { name: string; role: Role };

export const isDemo = () => companyDatabase() === null;

/** Null when nobody is signed in. */
export async function signedInPerson(): Promise<Person | null> {
  if (!isDemo()) return (await signedInStaff()) as Person | null;
  const value = (await cookies()).get(PERSON_COOKIE)?.value;
  const role = ROLES.find((known) => known === value) ?? "owner";
  return { name: PEOPLE[role].name, role };
}

/** For pages. Every page calls it: a layout alone does not protect the pages under it. */
export async function currentPerson(): Promise<Person> {
  return (await signedInPerson()) ?? redirect("/sign-in");
}

export const currentRole = async (): Promise<Role> => (await currentPerson()).role;

/** Only in the demo. */
export async function switchPerson(role: Role) {
  if (isDemo()) (await cookies()).set(PERSON_COOKIE, role, { httpOnly: true, sameSite: "lax", path: "/" });
}
