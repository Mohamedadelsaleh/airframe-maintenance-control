import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import "./globals.css";
import { ThemeToggle } from "./theme-toggle";

const ui = Geist({ subsets: ["latin"], weight: ["400", "500", "700"], variable: "--font-ui" });
const mono = Geist_Mono({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-mono" });

export const metadata: Metadata = {
  title: "Airframe — maintenance control",
  description: "Fleet airworthiness, defects and hour logs for a regional operator.",
};

const boot = `try{var t=localStorage.getItem('af-theme');if(t)document.documentElement.dataset.theme=t}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="day" suppressHydrationWarning className={`${ui.variable} ${mono.variable}`}>
      <head><script dangerouslySetInnerHTML={{ __html: boot }} /></head>
      <body>
        <div className="strip">
          <div className="strip-inner">
            <span className="brand">AIRFRAME<span>.</span></span>
            <nav style={{ display: "flex", gap: 14, fontSize: 13 }}>
              <Link href="/">Fleet</Link>
              <Link href="/defects">Defects</Link>
            </nav>
            <span style={{ flex: 1 }} />
            <span className="num" style={{ fontSize: 12, color: "var(--muted)" }}>DEPOT&nbsp;LGW&nbsp;·&nbsp;{new Date().toISOString().slice(0, 10)}</span>
            <ThemeToggle />
          </div>
        </div>
        {children}
      </body>
    </html>
  );
}
