import type { Metadata } from "next";
import { Source_Serif_4, Instrument_Sans } from "next/font/google";
import "./globals.css";
import { AppSidebar } from "@/components/app-sidebar";
import { currentUser } from "@/lib/auth";
import { ROLE_LABEL } from "@/lib/user-token";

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

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await currentUser();
  return (
    <html
      lang="en"
      data-theme="light"
      data-project="airframe"
      suppressHydrationWarning
      className={`${display.variable} ${ui.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: boot }} />
      </head>
      <body className="bg-background text-foreground antialiased">
        <div className="flex min-h-svh flex-col md:flex-row">
          {user ? <AppSidebar user={{ name: user.name, role: ROLE_LABEL[user.role], email: user.email }} /> : null}
          <div className="flex min-w-0 flex-1 flex-col">
            {user ? (
              <p className="text-muted-foreground border-b bg-muted/40 px-4 py-2 text-xs md:px-8">
                Demo data. Your changes are saved to a private copy tied to this browser session, and nobody else sees
                them.
              </p>
            ) : null}
            {children}
          </div>
        </div>
      </body>
    </html>
  );
}
