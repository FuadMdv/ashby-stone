import { FileText, Globe, Grid2x2, Hourglass, House, Layers2, MessageSquareText, Scissors } from "lucide-react";
import type { Metadata } from "next";
import { OfficeShell, type MenuGroup } from "@/components/admin/OfficeShell";
import { PersonSwitch } from "@/components/admin/PersonSwitch";
import { can } from "@/lib/roles";
import { currentRole } from "@/lib/session";
import { loadYard, menuCounts } from "@/lib/yard";
import "./shell.css";

export const metadata: Metadata = { title: "Office" };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const [role, yard] = await Promise.all([currentRole(), loadYard()]);
  const counts = menuCounts(yard);
  const sales: MenuGroup = { title: "Sales", items: [
    { href: "/admin", label: "Home", icon: <House /> },
    { href: "/admin/quotes", label: "Quotes", icon: <FileText />, count: counts.quotes },
    { href: "/admin/message", label: "Messages", icon: <MessageSquareText /> },
    { href: "/site", label: "Public site", icon: <Globe /> },
  ] };
  const stone: MenuGroup = { title: "Stone", items: [
    { href: "/admin/holds", label: "Holds", icon: <Hourglass />, count: counts.holds },
    { href: "/admin/cuts", label: "Cut plan", icon: <Scissors />, count: counts.cuts },
    { href: "/admin/slabs", label: "Slabs", icon: <Layers2 /> },
    { href: "/admin/yard", label: "Yard", icon: <Grid2x2 /> },
  ] };
  return (
    <OfficeShell menu={can(role, "manage-quotes") ? [sales, stone] : [stone]} person={<PersonSwitch role={role} />}>
      {children}
    </OfficeShell>
  );
}
