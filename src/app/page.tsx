import Link from "next/link";
import { Plus } from "lucide-react";

import { fleet, defectsFor } from "@/lib/data";
import { FleetTable, type FleetRow } from "@/components/fleet-table";
import { Button } from "@/components/ui/button";
import { daysUntil, dueLabel } from "@/lib/due";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function Fleet() {
  const [ac, defects] = await Promise.all([fleet(), defectsFor()]);
  const open = defects.filter((d) => d.status !== "closed");
  const aog = ac.filter((a) => a.status === "aog").length;
  const soonest = [...ac].sort((a, b) => a.aCheckDueDate.localeCompare(b.aCheckDueDate))[0];
  const overdue = ac.filter((a) => daysUntil(a.aCheckDueDate) < 0).sort((a, b) => a.aCheckDueDate.localeCompare(b.aCheckDueDate));
  const soonestDays = daysUntil(soonest.aCheckDueDate);
  const soonestLabel = new Date(`${soonest.aCheckDueDate}T00:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });

  const rows: FleetRow[] = ac.map((a) => {
    const list = open.filter((d) => d.tail === a.tail);
    const worst = list.some((d) => d.severity === "A") ? "A" : list.some((d) => d.severity === "B") ? "B" : list.length ? "C" : null;
    return {
      tail: a.tail,
      type: a.type,
      hours: a.hours,
      aCheckDueHours: a.aCheckDueHours,
      aCheckDueDate: a.aCheckDueDate,
      dueDays: daysUntil(a.aCheckDueDate),
      status: a.status,
      openDefects: list.length,
      worstSeverity: worst,
    };
  });

  const kpis = [
    { label: "Aircraft", value: String(ac.length), note: "on the certificate" },
    { label: "Open defects", value: String(open.length), note: `${defects.length - open.length} closed` },
    { label: "On ground", value: String(aog), note: "severity A", alert: aog > 0 },
    overdue.length
      ? {
          label: "Next A-check",
          value: `${overdue.length} overdue`,
          note: `${overdue[0].tail} · ${dueLabel(daysUntil(overdue[0].aCheckDueDate)).text}`,
          alert: true,
        }
      : { label: "Next A-check", value: soonestLabel, note: `${soonest.tail} · ${dueLabel(soonestDays).text}` },
  ];

  return (
    <main className="flex-1">
      <div className="border-b">
        <div className="flex flex-wrap items-end justify-between gap-4 px-4 py-6 md:px-8">
          <div>
            <h1 className="font-serif text-3xl font-bold tracking-tight md:text-4xl">Fleet airworthiness</h1>
            <p className="text-muted-foreground mt-1 text-sm">
              Hours are airframe totals. The register is sorted by the next A-check until you sort it.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" asChild>
              <Link href="/defects">Defect register</Link>
            </Button>
            <Button size="sm" asChild>
              <Link href={`/tail/${soonest.tail}`}>
                <Plus className="size-4" /> Log hours
              </Link>
            </Button>
          </div>
        </div>
      </div>

      <div className="space-y-6 px-4 py-6 md:px-8">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {kpis.map((k) => (
            <Card key={k.label} className="gap-1 py-4">
              <CardHeader className="gap-0">
                <CardDescription className="text-[11px] uppercase tracking-wider">{k.label}</CardDescription>
              </CardHeader>
              <CardContent>
                <div className={k.alert ? "text-2xl font-semibold tabular-nums text-destructive md:text-3xl" : "text-2xl font-semibold tabular-nums md:text-3xl"}>
                  {k.value}
                </div>
                <p className="text-muted-foreground mt-0.5 text-xs">{k.note}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-medium">The board</h2>
            <span className="text-muted-foreground text-xs">{rows.length} aircraft</span>
          </div>
          <FleetTable data={rows} />
        </div>
      </div>
    </main>
  );
}
