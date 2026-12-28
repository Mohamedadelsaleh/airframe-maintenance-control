"use client";

import { useActionState } from "react";

import { logHours } from "@/app/actions";
import { EMPTY_FORM } from "@/lib/form-state";
import { FormMessage } from "@/components/form-message";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function LogHoursForm({ tail }: { tail: string }) {
  const [state, action, pending] = useActionState(logHours, EMPTY_FORM);

  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="tail" value={tail} />
      <div className="space-y-1.5">
        <label htmlFor="hours" className="text-muted-foreground text-xs font-medium uppercase tracking-wider">
          Hours flown
        </label>
        <Input
          id="hours"
          name="hours"
          type="number"
          step="0.1"
          placeholder="1.4"
          className="tabular-nums"
          aria-invalid={Boolean(state.error)}
          aria-describedby="log-hours-message"
        />
      </div>
      <div className="space-y-1.5">
        <label htmlFor="cycles" className="text-muted-foreground text-xs font-medium uppercase tracking-wider">
          Cycles
        </label>
        <Input
          id="cycles"
          name="cycles"
          type="number"
          step="1"
          placeholder="2"
          className="tabular-nums"
          aria-invalid={Boolean(state.error)}
          aria-describedby="log-hours-message"
        />
      </div>
      <div id="log-hours-message" className="space-y-2">
        <FormMessage state={state} />
      </div>
      <Button type="submit" size="sm" disabled={pending}>
        {pending ? "Saving…" : "Add to tech log"}
      </Button>
    </form>
  );
}
