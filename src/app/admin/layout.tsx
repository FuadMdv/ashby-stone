import { FileText, Grid2x2, Hourglass, House, Layers2, MessageSquareText, Scissors } from "lucide-react";
import type { Metadata } from "next";
import { OfficeShell, type MenuItem } from "@/components/admin/OfficeShell";
import { PersonSwitch } from "@/components/admin/PersonSwitch";
import { SignOut } from "@/components/sign-in/SignOut";
import { can } from "@/lib/roles";
import { currentPerson, isDemo } from "@/lib/session";
import { loadYard, menuCounts } from "@/lib/yard";
import "./shell.css";

export const metadata: Metadata = { title: "Office" };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const { name, role } = await currentPerson();
  const yard = await loadYard();
  const counts = menuCounts(yard);
  const sales: MenuItem[] = [
    { href: "/admin", label: "Home", icon: <House /> },
    { href: "/admin/quotes", label: "Quotes", icon: <FileText />, count: counts.quotes },
    { href: "/admin/message", label: "Messages", icon: <MessageSquareText />, count: counts.messages },
  ];
  const stone: MenuItem[] = [
    { href: "/admin/holds", label: "Holds", icon: <Hourglass />, count: counts.holds },
    { href: "/admin/cuts", label: "Cut plan", icon: <Scissors />, count: counts.cuts },
    { href: "/admin/slabs", label: "Slabs", icon: <Layers2 /> },
    { href: "/admin/yard", label: "Yard", icon: <Grid2x2 /> },
  ];
  return (
    <OfficeShell menu={can(role, "manage-quotes") ? [...sales, ...stone] : stone} person={isDemo() ? <PersonSwitch role={role} /> : <div className="person"><SignOut name={name} /></div>}>
      {children}
    </OfficeShell>
  );
}
