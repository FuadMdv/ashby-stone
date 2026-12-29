import type { Metadata } from "next";
import "./base.css";
import "./drawing.css";

export const metadata: Metadata = {
  title: { default: "Ashby Stone Works", template: "%s | Ashby Stone Works" },
  description: "The office of a stone shop: every slab and remnant to scale, the cut plan, the holds and the quotes.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
