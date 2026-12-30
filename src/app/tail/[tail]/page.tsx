import Link from "next/link";
import { notFound } from "next/navigation";

import { aircraftByTail, defectsFor, hourLogs, tailHistory, workOrdersByDefect, workOrdersFor } from "@/lib/data";
import { currentUser, ROLE_LABEL } from "@/lib/auth";
import { RaiseDefectForm } from "@/components/raise-defect-form";
import { LogHoursForm } from "@/components/log-hours-form";
import { RaiseWorkOrderForm } from "@/components/raise-work-order-form";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { daysUntil, dueLabel } from "@/lib/due";
import { STATE_LABEL } from "@/lib/work-orders";

export const dynamic = "force-dynamic";

export default async function Tail({ params }: { params: Promise<{ tail: string }> }) {
  const { tail } = await params;
  const ac = await aircraftByTail(tail);
  if (!ac) notFound();

  const user = await currentUser();
  const canRaise = user?.role === "engineer" || user?.role === "certifying";
  const canLog = user?.role === "engineer" || user?.role === "planner";
  const canOrder = user?.role === "planner" || user?.role === "certifying";

  const [defects, logs, orders, orderByDefect, history] = await Promise.all([
    defectsFor(tail),
    hourLogs(tail),
    workOrdersFor(tail),
    workOrdersByDefect(),
    tailHistory(tail),
  ]);
  const toCheck = ac.aCheckDueHours - ac.hours;
  const due = dueLabel(daysUntil(ac.aCheckDueDate));
  const hoursPast = toCheck <= 0;

  return (
    <main className="flex-1">
      <div className="border-b">
        <div className="flex flex-wrap items-center justify-between gap-4 px-4 py-6 md:px-8">
          <div className="flex flex-wrap items-baseline gap-3">
            <h1 className="font-serif text-3xl font-bold tracking-tight tabular-nums md:text-4xl">{ac.tail}</h1>
            <span className="text-muted-foreground text-sm">{ac.type}</span>
            <Badge variant={ac.status === "aog" ? "alert" : "outline"} className="uppercase tracking-wider">
              {ac.status}
            </Badge>
          </div>
          <Button variant="outline" size="sm" asChild>
            <Link href="/">Back to fleet</Link>
          </Button>
        </div>
      </div>

      <div className="grid gap-6 px-4 py-6 md:px-8 lg:grid-cols-[1.6fr_1fr]">
        <div className="space-y-6">
          <section className="space-y-3">
            <h2 className="text-sm font-medium">Defects</h2>
            <div className="rounded-lg border bg-card">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead>Ref</TableHead>
                    <TableHead>Sev</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Raised</TableHead>
                    <TableHead>By</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Work order</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {defects.length ? (
                    defects.map((d) => (
                      <TableRow key={d.ref}>
                        <TableCell className="text-muted-foreground tabular-nums">{d.ref}</TableCell>
                        <TableCell>
                          <Badge variant={d.severity === "A" ? "alert" : "outline"}>SEV {d.severity}</Badge>
                        </TableCell>
                        <TableCell className="whitespace-normal">{d.title}</TableCell>
                        <TableCell className="text-muted-foreground tabular-nums">{d.raisedAt}</TableCell>
                        <TableCell className="text-muted-foreground whitespace-nowrap">{d.raisedBy ?? "seed"}</TableCell>
                        <TableCell
                          className={cn(
                            "text-xs font-medium uppercase tracking-wider",
                            d.status === "open" ? "text-destructive" : "text-muted-foreground",
                          )}
                        >
                          {d.status}
                        </TableCell>
                        <TableCell className="whitespace-nowrap">
                          {orderByDefect[d.ref] ? (
                            <Link href="/work-orders" className="tabular-nums underline-offset-4 hover:underline">
                              {orderByDefect[d.ref]}
                            </Link>
                          ) : canOrder ? (
                            <RaiseWorkOrderForm compact tail={ac.tail} defectRef={d.ref} defaultTitle={d.title} />
                          ) : (
                            <span className="text-muted-foreground text-xs">—</span>
                          )}
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={7} className="h-20 text-center text-muted-foreground">
                        No defects raised on this tail.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </section>

          <section className="space-y-3">
            <div className="flex items-baseline justify-between">
              <h2 className="text-sm font-medium">Work orders</h2>
              <Link href="/work-orders" className="text-muted-foreground text-xs underline-offset-4 hover:underline">
                All work orders
              </Link>
            </div>
            <div className="rounded-lg border bg-card">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead>Ref</TableHead>
                    <TableHead>Job</TableHead>
                    <TableHead>From</TableHead>
                    <TableHead>Assigned</TableHead>
                    <TableHead>State</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {orders.length ? (
                    orders.map((o) => (
                      <TableRow key={o.ref}>
                        <TableCell className="text-muted-foreground tabular-nums">{o.ref}</TableCell>
                        <TableCell className="whitespace-normal">{o.title}</TableCell>
                        <TableCell className="text-muted-foreground tabular-nums">{o.defectRef ?? "—"}</TableCell>
                        <TableCell className="text-muted-foreground whitespace-nowrap">
                          {o.assignedToName ?? <span className="text-xs">Unassigned</span>}
                        </TableCell>
                        <TableCell>
                          <Badge variant={o.state === "released" ? "outline" : "secondary"} className="uppercase tracking-wider">
                            {STATE_LABEL[o.state]}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={5} className="text-muted-foreground h-16 text-center text-sm">
                        No work orders on this tail yet.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
            {canOrder ? (
              <div className="rounded-lg border border-dashed p-3">
                <RaiseWorkOrderForm tail={ac.tail} />
              </div>
            ) : null}
          </section>

          <section className="space-y-3">
            <h2 className="text-sm font-medium">History</h2>
            {history.length ? (
              <ol className="space-y-2 rounded-lg border bg-card p-4">
                {history.map((h, i) => (
                  <li key={i} className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 border-b pb-2 text-sm last:border-0 last:pb-0">
                    <span className="text-muted-foreground tabular-nums text-xs">
                      {h.at.slice(0, 16).replace("T", " ")}Z
                    </span>
                    <span>{h.summary}</span>
                    <span className="text-muted-foreground text-xs">
                      {h.actor} · {h.role}
                      {h.licence ? ` · licence ${h.licence}` : ""}
                    </span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="text-muted-foreground rounded-lg border border-dashed px-4 py-3 text-sm">
                Nothing recorded on this tail yet. Raising a defect or a work order starts its history.
              </p>
            )}
          </section>

          {canRaise ? (
          <Card>
            <CardHeader>
              <CardTitle>Raise a defect</CardTitle>
              <CardDescription>Severity A grounds the aircraft immediately.</CardDescription>
            </CardHeader>
            <CardContent>
              <RaiseDefectForm tail={ac.tail} />
            </CardContent>
          </Card>
          ) : (
            <p className="text-muted-foreground rounded-lg border border-dashed px-4 py-3 text-sm">
              Raising a defect needs the engineer or certifying role. You are signed in as {user ? ROLE_LABEL[user.role] : "a guest"}.
            </p>
          )}
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Due</CardTitle>
              <CardDescription>Distance to the next A-check</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <div className={cn("text-3xl font-semibold tabular-nums", hoursPast && "text-destructive")}>
                  {Math.abs(toCheck).toFixed(1)}
                </div>
                <div className="text-muted-foreground text-xs">{hoursPast ? "hours past A-check" : "hours to A-check"}</div>
              </div>
              <div className="flex flex-wrap items-center gap-2 border-t pt-3">
                <Badge variant={due.overdue ? "alert" : "outline"} className="uppercase tracking-wider">
                  {due.text}
                </Badge>
                <span className={cn("text-xs tabular-nums", due.overdue ? "text-destructive" : "text-muted-foreground")}>
                  A-check due {ac.aCheckDueDate}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-4 border-t pt-4">
                <div>
                  <div className="text-lg font-medium tabular-nums">{ac.hours.toFixed(1)}</div>
                  <div className="text-muted-foreground text-xs">airframe hours</div>
                </div>
                <div>
                  <div className="text-lg font-medium tabular-nums">{ac.cycles}</div>
                  <div className="text-muted-foreground text-xs">cycles</div>
                </div>
              </div>
            </CardContent>
          </Card>

          {canLog ? (
          <Card>
            <CardHeader>
              <CardTitle>Log hours</CardTitle>
              <CardDescription>Adds to the tech log and the airframe total.</CardDescription>
            </CardHeader>
            <CardContent>
              <LogHoursForm tail={ac.tail} />
            </CardContent>
          </Card>
          ) : (
            <p className="text-muted-foreground rounded-lg border border-dashed px-4 py-3 text-sm">
              Logging hours needs the engineer or planner role. You are signed in as {user ? ROLE_LABEL[user.role] : "a guest"}.
            </p>
          )}

          <Card>
            <CardHeader>
              <CardTitle>Tech log</CardTitle>
              <CardDescription>Last eight entries</CardDescription>
            </CardHeader>
            <CardContent>
              {logs.length ? (
                <div className="overflow-hidden rounded-lg border">
                  <Table>
                    <TableHeader>
                      <TableRow className="hover:bg-transparent">
                        <TableHead>Hours</TableHead>
                        <TableHead>Cycles</TableHead>
                        <TableHead>By</TableHead>
                        <TableHead className="text-right">Logged (UTC)</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {logs.map((l, i) => (
                        <TableRow key={i}>
                          <TableCell className="tabular-nums">{l.hours.toFixed(1)}</TableCell>
                          <TableCell className="text-muted-foreground tabular-nums">{l.cycles}</TableCell>
                          <TableCell className="text-muted-foreground text-xs">{l.by}</TableCell>
                          <TableCell className="text-muted-foreground text-right text-xs tabular-nums">
                            {l.at.slice(0, 16).replace("T", " ")}Z
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              ) : (
                <p className="text-muted-foreground text-sm">Nothing logged yet.</p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </main>
  );
}
