import Link from "next/link";

import { engineers, fleet, workOrders } from "@/lib/data";
import { currentUser, ROLE_LABEL } from "@/lib/auth";
import { RaiseWorkOrderForm } from "@/components/raise-work-order-form";
import { AdvanceWorkOrder, AssignWorkOrder } from "@/components/work-order-actions";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { STATE_LABEL, STATE_ORDER } from "@/lib/work-orders";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function WorkOrders() {
  const [orders, aircraft, team, user] = await Promise.all([workOrders(), fleet(), engineers(), currentUser()]);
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
              {orders.length} on the certificate, {openCount} still open. Grouped by where each job stands, oldest first.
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
                        <TableRow key={o.ref}>
                          <TableCell className="text-muted-foreground tabular-nums">{o.ref}</TableCell>
                          <TableCell>
                            <Link
                              href={`/tail/${o.tail}`}
                              className="font-medium tabular-nums underline-offset-4 hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/40 rounded outline-none"
                            >
                              {o.tail}
                            </Link>
                          </TableCell>
                          <TableCell className="whitespace-normal">{o.title}</TableCell>
                          <TableCell className="text-muted-foreground tabular-nums">
                            {o.defectRef ? (
                              <Link href="/defects" className="underline-offset-4 hover:underline">
                                {o.defectRef}
                              </Link>
                            ) : (
                              "—"
                            )}
                          </TableCell>
                          <TableCell className="text-muted-foreground whitespace-nowrap">
                            {canAssign && state !== "released" ? (
                              <AssignWorkOrder orderRef={o.ref} engineers={team} assignedTo={o.assignedTo} />
                            ) : (
                              o.assignedToName ?? <span className="text-xs">Unassigned</span>
                            )}
                          </TableCell>
                          <TableCell className="text-muted-foreground tabular-nums text-xs">{o.createdAt.slice(0, 10)}</TableCell>
                          <TableCell className="whitespace-normal align-top text-right">
                            {state === "released" ? (
                              <span className={cn("text-muted-foreground text-xs")}>
                                by {o.events.filter((e) => e.to === "released").at(-1)?.by ?? "certifying staff"}
                              </span>
                            ) : user ? (
                              <AdvanceWorkOrder orderRef={o.ref} state={o.state} role={user.role} />
                            ) : null}
                          </TableCell>
                        </TableRow>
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
