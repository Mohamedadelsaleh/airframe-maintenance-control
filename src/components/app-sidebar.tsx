"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { ClipboardList, Menu, Plane, ShieldAlert, X } from "lucide-react";

import { signOut } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/app/theme-toggle";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/", label: "Fleet", icon: Plane },
  { href: "/defects", label: "Defects", icon: ShieldAlert },
  { href: "/work-orders", label: "Work orders", icon: ClipboardList },
];

export function AppSidebar({ user }: { user: { name: string; role: string; email: string } }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);

  const nav = (
    <nav className="flex flex-col gap-1">
      {NAV.map((item) => {
        const active = item.href === "/" ? path === "/" : path === item.href || path.startsWith(`${item.href}/`);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={() => setOpen(false)}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex h-9 items-center gap-2.5 rounded-md px-2.5 text-sm outline-none transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/40",
              active
                ? "bg-secondary font-medium text-foreground shadow-[inset_2px_0_0_0_var(--destructive)]"
                : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground",
            )}
          >
            <Icon className="size-4" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <>
      {/* desktop */}
      <aside className="hidden w-60 shrink-0 border-r bg-sidebar md:flex md:flex-col">
        <div className="flex h-14 items-center gap-2 border-b px-4">
          <span className="font-serif text-lg font-bold leading-none">Airframe</span>
          <span className="rounded border px-1.5 py-0.5 text-[10px] uppercase tracking-wider text-muted-foreground">
            depot LGW
          </span>
        </div>
        <div className="flex-1 p-3">{nav}</div>
        <div className="space-y-3 border-t p-3">
          <div className="px-1">
            <div className="truncate text-sm font-medium">{user.name}</div>
            <div className="text-muted-foreground truncate text-xs">{user.role}</div>
          </div>
          <form action={signOut}>
            <Button type="submit" variant="outline" size="sm" className="w-full">
              Sign out
            </Button>
          </form>
          <ThemeToggle />
        </div>
      </aside>

      {/* mobile bar */}
      <div className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b bg-background px-4 md:hidden">
        <Button variant="ghost" size="icon" aria-label="Open navigation" onClick={() => setOpen(true)}>
          <Menu />
        </Button>
        <span className="font-serif text-lg font-bold">Airframe</span>
        <div className="ml-auto">
          <ThemeToggle />
        </div>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 flex w-64 flex-col border-r bg-sidebar p-3">
            <div className="mb-3 flex items-center justify-between px-1">
              <span className="font-serif text-lg font-bold">Airframe</span>
              <Button variant="ghost" size="icon" aria-label="Close navigation" onClick={() => setOpen(false)}>
                <X />
              </Button>
            </div>
            {nav}
            <div className="mt-auto space-y-3 border-t p-1 pt-3">
              <div>
                <div className="truncate text-sm font-medium">{user.name}</div>
                <div className="text-muted-foreground truncate text-xs">{user.role}</div>
              </div>
              <form action={signOut}>
                <Button type="submit" variant="outline" size="sm" className="w-full">
                  Sign out
                </Button>
              </form>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
