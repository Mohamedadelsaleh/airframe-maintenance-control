"use client";

import { useActionState } from "react";

import { raiseDefect } from "@/app/actions";
import { EMPTY_FORM } from "@/lib/form-state";
import { FormMessage } from "@/components/form-message";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

export function RaiseDefectForm({ tail }: { tail: string }) {
  const [state, action, pending] = useActionState(raiseDefect, EMPTY_FORM);

  return (
    <form action={action} className="grid gap-3 sm:grid-cols-[1fr_180px]">
      <input type="hidden" name="tail" value={tail} />
      <div className="space-y-1.5">
        <label htmlFor="title" className="text-muted-foreground text-xs font-medium uppercase tracking-wider">
          Description
        </label>
        <Input
          id="title"
          name="title"
          placeholder="e.g. Nose wheel shimmy on landing"
          aria-invalid={Boolean(state.error)}
          aria-describedby="raise-defect-message"
        />
      </div>
      <div className="space-y-1.5">
        <label htmlFor="severity" className="text-muted-foreground text-xs font-medium uppercase tracking-wider">
          Severity
        </label>
        <Select id="severity" name="severity" defaultValue="C">
          <option value="A">A — grounding</option>
          <option value="B">B — MEL, short</option>
          <option value="C">C — next check</option>
          <option value="D">D — monitor</option>
        </Select>
      </div>
      <div id="raise-defect-message" className="sm:col-span-2">
        <FormMessage state={state} />
      </div>
      <div className="sm:col-span-2">
        <Button type="submit" size="sm" disabled={pending}>
          {pending ? "Raising…" : "Raise defect"}
        </Button>
      </div>
    </form>
  );
}
