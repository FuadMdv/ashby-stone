import { cookies } from "next/headers";
import { can, ROLES, type Permission, type Role } from "./roles";

/** Stands in for a real sign-in: the cookie says who is at the desk. Replace with Supabase Auth before going live. */
export const PERSON_COOKIE = "ashby-person";

export async function currentRole(): Promise<Role> {
  const value = (await cookies()).get(PERSON_COOKIE)?.value;
  return ROLES.find((role) => role === value) ?? "owner";
}

export const isAllowed = async (permission: Permission) => can(await currentRole(), permission);
