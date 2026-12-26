import Link from "next/link";
import { notFound } from "next/navigation";

import { aircraftByTail, defectsFor, hourLogs } from "@/lib/data";
import { currentUser, ROLE_LABEL } from "@/lib/auth";
import { logHours, raiseDefect } from "@/app/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { daysUntil, dueLabel } from "@/lib/due";

export const dynamic = "force-dynamic";

export default async function Tail({ params }: { params: Promise<{ tail: string }> }) {
  const { tail } = await params;
  const ac = await aircraftByTail(tail);
  if (!ac) notFound();

  const user = await currentUser();
  const canRaise = user?.role === "engineer" || user?.role === "certifying";
  const canLog = user?.role === "engineer" || user?.role === "planner";

  const [defects, logs] = await Promise.all([defectsFor(tail), hourLogs(tail)]);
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
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={6} className="h-20 text-center text-muted-foreground">
                        No defects raised on this tail.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </section>

          {canRaise ? (
          <Card>
            <CardHeader>
              <CardTitle>Raise a defect</CardTitle>
              <CardDescription>Severity A grounds the aircraft immediately.</CardDescription>
            </CardHeader>
            <CardContent>
              <form action={raiseDefect} className="grid gap-3 sm:grid-cols-[1fr_180px]">
                <input type="hidden" name="tail" value={ac.tail} />
                <div className="space-y-1.5">
                  <label htmlFor="title" className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    Description
                  </label>
                  <Input id="title" name="title" required placeholder="e.g. Nose wheel shimmy on landing" />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="severity" className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    Severity
                  </label>
                  <Select id="severity" name="severity" defaultValue="C">
                    <option value="A">A — grounding</option>
                    <option value="B">B — MEL, short</option>
                    <option value="C">C — next check</option>
                    <option value="D">D — monitor</option>
                  </Select>
                </div>
                <div className="sm:col-span-2">
                  <Button type="submit" size="sm">
                    Raise defect
                  </Button>
                </div>
              </form>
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
              <form action={logHours} className="space-y-3">
                <input type="hidden" name="tail" value={ac.tail} />
                <div className="space-y-1.5">
                  <label htmlFor="hours" className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    Hours flown
                  </label>
                  <Input id="hours" name="hours" type="number" step="0.1" min="0.1" required placeholder="1.4" className="tabular-nums" />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="cycles" className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    Cycles
                  </label>
                  <Input id="cycles" name="cycles" type="number" step="1" min="0" required placeholder="2" className="tabular-nums" />
                </div>
                <Button type="submit" size="sm">
                  Add to tech log
                </Button>
              </form>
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
