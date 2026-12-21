import { redirect } from "next/navigation";
import { ShieldCheck } from "lucide-react";

import { signIn } from "@/app/actions";
import { currentUser, DEMO_PASSWORD, ROLE_LABEL, SEED_USERS } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export const dynamic = "force-dynamic";

export default async function SignIn({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const { next, error } = await searchParams;
  const target = next && next.startsWith("/") ? next : "/";
  const user = await currentUser();
  if (user) redirect(target);

  return (
    <main className="flex min-h-svh items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm space-y-4">
        <div className="flex items-center gap-2">
          <span className="font-serif text-xl font-bold">Airframe</span>
          <span className="text-muted-foreground rounded border px-1.5 py-0.5 text-[10px] uppercase tracking-wider">
            depot LGW
          </span>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="font-serif text-xl">Sign in</CardTitle>
            <CardDescription>Maintenance control for a regional operator.</CardDescription>
          </CardHeader>
          <CardContent>
            <form action={signIn} className="space-y-3">
              <input type="hidden" name="next" value={target} />
              <div className="space-y-1.5">
                <label htmlFor="email" className="text-muted-foreground text-xs font-medium uppercase tracking-wider">
                  Email
                </label>
                <Input id="email" name="email" type="email" autoComplete="username" required placeholder="planner@airframe.demo" />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="password" className="text-muted-foreground text-xs font-medium uppercase tracking-wider">
                  Password
                </label>
                <Input id="password" name="password" type="password" autoComplete="current-password" required />
              </div>
              {error ? (
                <p role="alert" className="text-destructive text-sm">
                  That email and password do not match an account.
                </p>
              ) : null}
              <Button type="submit" className="w-full">
                <ShieldCheck className="size-4" /> Sign in
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="text-muted-foreground space-y-1 text-xs">
          <p className="text-foreground font-medium">Demo accounts</p>
          {SEED_USERS.map((u) => (
            <p key={u.email} className="tabular-nums">
              {u.email} · {ROLE_LABEL[u.role]} · {u.name}
            </p>
          ))}
          <p>
            Password for all three: <span className="text-foreground font-medium">{DEMO_PASSWORD}</span>
          </p>
          <p>Every visitor gets a private copy of the fleet, so nothing you do here reaches anyone else.</p>
        </div>
      </div>
    </main>
  );
}
