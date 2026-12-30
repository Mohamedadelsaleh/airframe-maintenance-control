import Link from "next/link";

import { aircraftByTail, defectsFor, engineers, fleet, workOrderByRef, workOrders } from "@/lib/data";
import { currentUser, ROLE_LABEL } from "@/lib/auth";
import { RaiseWorkOrderForm } from "@/components/raise-work-order-form";
import { WorkOrderRow } from "@/components/work-order-row";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { STATE_LABEL, STATE_ORDER } from "@/lib/work-orders";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function WorkOrders({ searchParams }: { searchParams: Promise<{ released?: string }> }) {
  const { released } = await searchParams;
  const [orders, aircraft, team, user, defects] = await Promise.all([
    workOrders(),
    fleet(),
    engineers(),
    currentUser(),
    defectsFor(),
  ]);
  const defectTitle = new Map(defects.map((d) => [d.ref, d.title]));

  // Read the release back from the record rather than carrying a sentence through the URL.
  let banner: string | null = null;
  if (released) {
    const wo = await workOrderByRef(released);
    if (wo?.release) {
      const parts = [`${wo.ref} released under licence ${wo.release.licence}.`];
      if (wo.defectRef) {
        const defect = defects.find((d) => d.ref === wo.defectRef);
        if (defect) {
          parts.push(
            defect.status === "closed"
              ? `${defect.ref} closed.`
              : `${defect.ref} deferred under the MEL until ${defect.melDue ?? "—"}.`
          );
        }
      }
      const tail = await aircraftByTail(wo.tail);
      if (tail) {
        if (tail.status === "aog") {
          const still = defects.filter((d) => d.tail === tail.tail && d.severity === "A" && d.status !== "closed");
          if (still.length) {
            parts.push(`${tail.tail} stays on ground: ${still.map((d) => `${d.ref} is still open`).join(", ")}.`);
          }
        } else if (tail.status === "check") {
          parts.push(`${tail.tail} is in check, so it is not released for service yet.`);
        } else {
          parts.push(`${tail.tail} is serviceable.`);
        }
      }
      banner = parts.join(" ");
    }
  }
  const canRaise = user?.role === "planner" || user?.role === "certifying";
  const canAssign = canRaise;
  const openCount = orders.filter((o) => o.state !== "released").length;

  return (
    <main className="flex-1">
      <div className="border-b">
        <div className="flex flex-wrap items-end justify-between gap-4 px-4 py-6 md:px-8">
          <div>
            <h1 className="font-serif text-3xl font-bold tracking-tight md:text-4xl">Work orders</h1>
            <p className="text-muted-foreground mt-1 text-sm">
              {orders.length} work orders, {openCount} still open. Grouped by where each job stands, oldest first.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="uppercase tracking-wider">
              {user ? ROLE_LABEL[user.role] : "Guest"}
            </Badge>
            <Link href="/defects" className="text-muted-foreground text-sm underline-offset-4 hover:underline">
              Defect register
            </Link>
          </div>
        </div>
      </div>

      <div className="space-y-6 px-4 py-6 md:px-8">
        {banner ? (
          <p role="status" className="rounded-lg border bg-card px-4 py-3 text-sm">
            {banner}{" "}
            <Link href="/work-orders" className="text-muted-foreground underline-offset-4 hover:underline">
              Dismiss
            </Link>
          </p>
        ) : null}
        {canRaise ? (
          <Card>
            <CardHeader>
              <CardTitle>Raise a work order</CardTitle>
              <CardDescription>
                A job starts open and unassigned. From a defect, use the button on the tail page so the link is kept.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <RaiseWorkOrderForm tails={aircraft.map((a) => a.tail)} />
            </CardContent>
          </Card>
        ) : (
          <p className="text-muted-foreground rounded-lg border border-dashed px-4 py-3 text-sm">
            Raising a work order needs the planner or certifying role. You are signed in as{" "}
            {user ? ROLE_LABEL[user.role] : "a guest"}.
          </p>
        )}

        {STATE_ORDER.map((state) => {
          const rows = orders.filter((o) => o.state === state);
          return (
            <section key={state} className="space-y-2">
              <div className="flex items-baseline justify-between">
                <h2 className="text-sm font-medium">
                  {STATE_LABEL[state]} <span className="text-muted-foreground tabular-nums">({rows.length})</span>
                </h2>
                <span className="text-muted-foreground text-xs">
                  {state === "released" ? "closed jobs, newest last" : "oldest first"}
                </span>
              </div>
              <div className="rounded-lg border bg-card">
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead>Ref</TableHead>
                      <TableHead>Tail</TableHead>
                      <TableHead>Job</TableHead>
                      <TableHead>From</TableHead>
                      <TableHead>Assigned</TableHead>
                      <TableHead>Raised</TableHead>
                      <TableHead className="w-[14rem] text-right">Next move</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rows.length ? (
                      rows.map((o) => (
                        <WorkOrderRow
                          key={o.ref}
                          order={{
                            ref: o.ref,
                            tail: o.tail,
                            title: o.title,
                            defectRef: o.defectRef ?? null,
                            defectTitle: o.defectRef ? defectTitle.get(o.defectRef) ?? null : null,
                            state: o.state,
                            assignedTo: o.assignedTo ?? null,
                            assignedToName: o.assignedToName ?? null,
                            createdAt: o.createdAt,
                            releasedBy: o.release?.by ?? o.events.filter((e) => e.to === "released").at(-1)?.by ?? null,
                            licence: o.release?.licence ?? null,
                          }}
                          engineers={team}
                          role={user?.role}
                          canAssign={canAssign}
                          columnCount={7}
                        />
                      ))
                    ) : (
                      <TableRow>
                        <TableCell colSpan={7} className="text-muted-foreground h-16 text-center text-sm">
                          Nothing {state === "released" ? "released yet" : `in ${STATE_LABEL[state].toLowerCase()}`}.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            </section>
          );
        })}
      </div>
    </main>
  );
}
