"use client";

import { useActionState, useState } from "react";

import { releaseWorkOrder } from "@/app/actions";
import { EMPTY_FORM } from "@/lib/form-state";
import { FormMessage } from "@/components/form-message";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ATTESTATION } from "@/lib/release";

/**
 * The release form sits inside the row it acts on, so the other work orders stay visible while
 * someone decides. A refusal is a sentence here, never a control that does nothing.
 */
export function ReleasePanel({
  orderRef,
  defectRef,
  defectTitle,
}: {
  orderRef: string;
  defectRef?: string | null;
  defectTitle?: string | null;
}) {
  const [state, action, pending] = useActionState(releaseWorkOrder, EMPTY_FORM);
  // Nothing is chosen for the signer. The defect outcome is the most consequential choice on this
  // panel, and a default would mean a name and a licence attached to a decision nobody made.
  const [outcome, setOutcome] = useState<"" | "rectified" | "deferred">("");
  // The fields are controlled so a validation failure never costs the licence number someone typed.
  const [licence, setLicence] = useState("");
  const [melDue, setMelDue] = useState("");
  const [attestation, setAttestation] = useState(false);

  return (
    <form action={action} className="space-y-3 border-t bg-muted/30 px-4 py-4">
      <input type="hidden" name="ref" value={orderRef} />
      <p className="text-xs font-medium uppercase tracking-wider">Release {orderRef} to service</p>

      {defectRef ? (
        <fieldset className="space-y-1.5">
          <legend className="text-muted-foreground text-xs uppercase tracking-wider">What happened to {defectRef}?</legend>
          <p className="text-muted-foreground text-xs">{defectTitle}</p>
          <div className="flex flex-wrap gap-4 pt-1">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="radio"
                name="outcome"
                value="rectified"
                checked={outcome === "rectified"}
                onChange={() => setOutcome("rectified")}
              />
              Rectified, close the defect
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="radio"
                name="outcome"
                value="deferred"
                checked={outcome === "deferred"}
                onChange={() => setOutcome("deferred")}
              />
              Deferred under the MEL
            </label>
          </div>
          {outcome === "" ? (
            <p className="text-muted-foreground text-xs">
              Choose one before signing. Nothing is selected for you.
            </p>
          ) : null}
        </fieldset>
      ) : (
        <input type="hidden" name="outcome" value="rectified" />
      )}

      {defectRef && outcome === "deferred" ? (
        <div className="space-y-1.5">
          <label htmlFor={`mel-${orderRef}`} className="text-muted-foreground text-xs font-medium uppercase tracking-wider">
            MEL runs out on
          </label>
          <Input
            id={`mel-${orderRef}`}
            name="melDue"
            type="date"
            value={melDue}
            onChange={(e) => setMelDue(e.target.value)}
            aria-describedby={`release-msg-${orderRef}`}
          />
        </div>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-[220px_1fr]">
        <div className="space-y-1.5">
          <label htmlFor={`licence-${orderRef}`} className="text-muted-foreground text-xs font-medium uppercase tracking-wider">
            Licence number
          </label>
          <Input
            id={`licence-${orderRef}`}
            name="licence"
            placeholder="UK.66.12345"
            value={licence}
            onChange={(e) => setLicence(e.target.value)}
            aria-describedby={`release-msg-${orderRef}`}
            aria-invalid={Boolean(state.error)}
          />
        </div>
        <label className="flex items-start gap-2 text-xs leading-snug sm:pt-6">
          <input
            type="checkbox"
            name="attestation"
            className="mt-0.5"
            checked={attestation}
            onChange={(e) => setAttestation(e.target.checked)}
          />
          <span>{ATTESTATION}</span>
        </label>
      </div>

      <div id={`release-msg-${orderRef}`} className="space-y-2">
        <FormMessage state={state} />
      </div>

      <Button type="submit" size="sm" disabled={pending}>
        {pending ? "Releasing…" : "Sign and release"}
      </Button>
    </form>
  );
}
