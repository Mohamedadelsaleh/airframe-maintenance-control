"use client";

import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/", label: "Fleet" },
  { href: "/defects", label: "Defects" },
];

function Pending() {
  const { pending } = useLinkStatus();
  return (
    <span className="tab-pending" data-on={pending || undefined} aria-hidden={!pending}>
      <span className="spinner" />
    </span>
  );
}

export function TabNav() {
  const path = usePathname();
  return (
    <nav className="tabs" aria-label="Sections">
      {TABS.map((t) => {
        const active = t.href === "/" ? path === "/" : path.startsWith(t.href);
        return (
          <Link
            key={t.href}
            href={t.href}
            className="tab"
            data-active={active || undefined}
            aria-current={active ? "page" : undefined}
          >
            <span>{t.label}</span>
            <Pending />
          </Link>
        );
      })}
    </nav>
  );
}
