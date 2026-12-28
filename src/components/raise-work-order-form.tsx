"use client";

import { useActionState } from "react";

import { raiseWorkOrder } from "@/app/actions";
import { EMPTY_FORM } from "@/lib/form-state";
import { FormMessage } from "@/components/form-message";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

/**
 * Raises a work order, from a tail or from a defect. With `tail` fixed the aircraft is a hidden
 * field; from the work orders page the planner picks it.
 */
export function RaiseWorkOrderForm({
  tails,
  tail,
  defectRef,
  defaultTitle,
  compact = false,
}: {
  tails?: string[];
  tail?: string;
  defectRef?: string;
  defaultTitle?: string;
  compact?: boolean;
}) {
  const [state, action, pending] = useActionState(raiseWorkOrder, EMPTY_FORM);

  if (compact) {
    return (
      <form action={action} className="flex flex-wrap items-center gap-2">
        <input type="hidden" name="tail" value={tail ?? ""} />
        <input type="hidden" name="defectRef" value={defectRef ?? ""} />
        <input type="hidden" name="title" value={defaultTitle ?? ""} />
        <Button type="submit" size="sm" variant="outline" disabled={pending}>
          {pending ? "Raising…" : "Raise work order"}
        </Button>
        <FormMessage state={state} />
      </form>
    );
  }

  return (
    <form action={action} className="grid gap-3 sm:grid-cols-[150px_1fr_auto] sm:items-end">
      {tail ? (
        <input type="hidden" name="tail" value={tail} />
      ) : (
        <div className="space-y-1.5">
          <label htmlFor="wo-tail" className="text-muted-foreground text-xs font-medium uppercase tracking-wider">
            Tail
          </label>
          <Select id="wo-tail" name="tail" defaultValue={tails?.[0] ?? ""} required>
            {(tails ?? []).map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </Select>
        </div>
      )}
      <div className="space-y-1.5">
        <label htmlFor="wo-title" className="text-muted-foreground text-xs font-medium uppercase tracking-wider">
          Job
        </label>
        <Input
          id="wo-title"
          name="title"
          defaultValue={defaultTitle}
          placeholder="e.g. Replace the no. 2 engine oil filter"
          aria-invalid={Boolean(state.error)}
          aria-describedby="wo-message"
        />
      </div>
      <Button type="submit" size="sm" disabled={pending}>
        {pending ? "Raising…" : "Raise work order"}
      </Button>
      {defectRef ? <input type="hidden" name="defectRef" value={defectRef} /> : null}
      <div id="wo-message" className="sm:col-span-3">
        <FormMessage state={state} />
      </div>
    </form>
  );
}
