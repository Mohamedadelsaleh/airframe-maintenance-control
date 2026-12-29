"use client";

import { useActionState } from "react";

import { advanceWorkOrder, assignWorkOrder } from "@/app/actions";
import { EMPTY_FORM } from "@/lib/form-state";
import { FormMessage } from "@/components/form-message";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { ADVANCE_LABEL, canAdvance, nextState, refusalMessage } from "@/lib/work-orders";
import type { Role } from "@/lib/user-token";
import type { WorkOrderState } from "@/lib/db";

/** The move a work order can make next, offered only to a role the server will accept. */
export function AdvanceWorkOrder({ orderRef, state: woState, role }: { orderRef: string; state: WorkOrderState; role: Role }) {
  const [state, action, pending] = useActionState(advanceWorkOrder, EMPTY_FORM);
  const to = nextState(woState);
  // A control that looks available and does nothing is a lie. The button is disabled for a role
  // that cannot make the move, and its accessible description is the sentence explaining why.
  // The server checks the same rule again, so a crafted request is still refused.
  const allowed = to ? canAdvance(role, woState) : false;
  const noteId = `wo-note-${orderRef}`;
  const note = to && !allowed ? refusalMessage(role, woState, to) : null;

  return (
    <form action={action} className="flex w-[13rem] flex-col items-start gap-1">
      <input type="hidden" name="ref" value={orderRef} />
      <Button
        type="submit"
        size="sm"
        variant={woState === "awaiting_inspection" && role === "certifying" ? "default" : "outline"}
        disabled={pending || !allowed}
        aria-disabled={pending || !allowed ? true : undefined}
        aria-describedby={note ? noteId : undefined}
      >
        {pending ? "Moving…" : to ? ADVANCE_LABEL[woState] : "Released"}
      </Button>
      {note ? (
        <p id={noteId} className="text-muted-foreground text-xs leading-snug">
          {note}
        </p>
      ) : null}
      <FormMessage state={state} />
    </form>
  );
}

export function AssignWorkOrder({
  orderRef,
  engineers,
  assignedTo,
}: {
  orderRef: string;
  engineers: Array<{ email: string; name: string }>;
  assignedTo?: string | null;
}) {
  const [state, action, pending] = useActionState(assignWorkOrder, EMPTY_FORM);

  return (
    <form action={action} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="ref" value={orderRef} />
      <Select
        key={assignedTo ?? "unassigned"}
        name="engineer"
        defaultValue={assignedTo ?? ""}
        aria-label={`Assign ${orderRef}`}
        className="h-8 w-[150px] text-xs"
      >
        <option value="">Unassigned</option>
        {engineers.map((e) => (
          <option key={e.email} value={e.email}>
            {e.name}
          </option>
        ))}
      </Select>
      <Button type="submit" size="sm" variant="ghost" disabled={pending}>
        {pending ? "Saving…" : "Assign"}
      </Button>
      <FormMessage state={state} />
    </form>
  );
}
