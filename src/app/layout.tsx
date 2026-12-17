import type { Metadata } from "next";
import { Source_Serif_4, Instrument_Sans } from "next/font/google";
import "./globals.css";
import { TabNav } from "./tab-nav";
import { ThemeToggle } from "./theme-toggle";

const display = Source_Serif_4({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-display",
  display: "swap",
});

const ui = Instrument_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-ui",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Airframe — maintenance control",
  description: "Fleet airworthiness, defects and hour logs for a regional operator.",
};

const boot = `try{var t=localStorage.getItem('af-theme');if(t==='night')t='dark';if(t==='day')t='light';if(t==='dark'||t==='light')document.documentElement.dataset.theme=t}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      data-theme="light"
      suppressHydrationWarning
      className={`${display.variable} ${ui.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: boot }} />
      </head>
      <body>
        <header className="head">
          <div className="head-in">
            <span className="brand">Airframe</span>
            <TabNav />
            <ThemeToggle />
          </div>
        </header>
        {children}
      </body>
    </html>
  );
}
