import type { Metadata } from "next";
import "./base.css";
import "./drawing.css";

export const metadata: Metadata = {
  title: { default: "Ashby Stone Works", template: "%s | Ashby Stone Works" },
  description: "Countertops cut from slabs you can see. Enter your sizes and see which slabs and remnants fit.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
