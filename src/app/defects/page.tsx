import Link from "next/link";

import { defectsFor, workOrdersByDefect } from "@/lib/data";
import { DefectsTable, type DefectRow } from "@/components/defects-table";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function Defects({ searchParams }: { searchParams: Promise<{ sev?: string }> }) {
  const { sev } = await searchParams;
  const [all, byDefect] = await Promise.all([defectsFor(), workOrdersByDefect()]);
  const rows: DefectRow[] = all.map((d) => ({
    ref: d.ref,
    tail: d.tail,
    title: d.title,
    severity: d.severity,
    raisedAt: d.raisedAt,
    status: d.status,
    melDue: d.melDue,
    woRef: byDefect[d.ref],
  }));

  return (
    <main className="flex-1">
      <div className="border-b">
        <div className="flex flex-wrap items-end justify-between gap-4 px-4 py-6 md:px-8">
          <div>
            <h1 className="font-serif text-3xl font-bold tracking-tight md:text-4xl">Defect register</h1>
            <p className="text-muted-foreground mt-1 text-sm">
              Every defect raised on the certificate, newest first. Severity A grounds the aircraft.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {["", "A", "B", "C", "D"].map((s) => {
              const active = sev === s || (!sev && !s);
              return (
                <Button key={s || "all"} asChild variant={active ? "secondary" : "ghost"} size="sm" className="tabular-nums">
                  <Link href={s ? `/defects?sev=${s}` : "/defects"} aria-current={active ? "page" : undefined}>
                    <span className={cn(active && "font-semibold")}>{s ? `SEV ${s}` : "ALL"}</span>
                  </Link>
                </Button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="space-y-3 px-4 py-6 md:px-8">
        <DefectsTable data={rows} sev={sev} />
      </div>
    </main>
  );
}
