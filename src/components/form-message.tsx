"use client";

import type { FormState } from "@/lib/form-state";
import { cn } from "@/lib/utils";

/** The one place a form says what happened. Announced, so a screen reader hears it too. */
export function FormMessage({ state, className }: { state: FormState; className?: string }) {
  if (!state.error && !state.ok) return null;
  return (
    <p
      role={state.error ? "alert" : "status"}
      aria-live="polite"
      className={cn("text-xs", state.error ? "text-destructive font-medium" : "text-muted-foreground", className)}
    >
      {state.error ?? state.ok}
    </p>
  );
}
