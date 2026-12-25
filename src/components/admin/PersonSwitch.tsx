"use client";

import { ChevronsUpDown } from "lucide-react";
import { PEOPLE, ROLES, type Role } from "@/lib/roles";
import { useSend } from "../useSend";
import { Initials } from "./Initials";

/** The sample yard has no passwords: whoever is at the desk picks a name here. The list lies over the whole row. */
export function PersonSwitch({ role }: { role: Role }) {
  const { send, isSending } = useSend();
  return (
    <div className="person">
      <Initials name={PEOPLE[role].name} />
      <p><b>{PEOPLE[role].name}</b>{PEOPLE[role].title}</p>
      <ChevronsUpDown />
      <select aria-label="Switch person" value={role} disabled={isSending} onChange={(e) => send("POST", "/api/session", { role: e.target.value })}>
        {ROLES.map((r) => <option key={r} value={r}>{PEOPLE[r].name}, {PEOPLE[r].title}</option>)}
      </select>
    </div>
  );
}
