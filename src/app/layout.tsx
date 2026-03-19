import "./globals.css";
import "./layout.css";
import Link from "next/link";
import type { ReactNode } from "react";
import AuthPanel from "../components/auth-panel";

export const metadata = {
  title: "Tweek",
  description: "Local-first planning system"
};

const navItems = [
  { href: "/", label: "面板" },
  { href: "/vision", label: "愿景" },
  { href: "/plans", label: "计划" },
  { href: "/week", label: "周历" },
  { href: "/reviews", label: "回顾" }
];

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <div className="page">
          <aside className="sidebar">
            <div className="brand">TWEEK</div>
            <nav className="nav">
              {navItems.map((item) => (
                <Link key={item.href} href={item.href}>
                  {item.label}
                </Link>
              ))}
            </nav>
            <AuthPanel />
          </aside>
          <main className="main">{children}</main>
        </div>
      </body>
    </html>
  );
}
