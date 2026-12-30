import type { WorkOrderState } from "./db";
import type { Role } from "./user-token";

/** A role as a noun with its article: "A planner", "An engineer", "Certifying staff". */
export function roleNoun(role: Role): string {
  if (role === "certifying") return "Certifying staff";
  return role === "engineer" ? "An engineer" : "A planner";
}

/**
 * Releasing a job and returning an aircraft to service is one act with two meanings, and it is
 * certifying staff's signature alone. Every rule here is a sentence the panel shows, so a refusal
 * is never a hidden control.
 */
export type ReleaseOutcome = "rectified" | "deferred";

export type ReleaseInput = {
  role: Role;
  state: WorkOrderState;
  licence: string;
  attestation: boolean;
  outcome: ReleaseOutcome | "";
  melDue?: string;
  today?: string;
};

export type ReleaseCheck = { ok: true; licence: string } | { ok: false; error: string };

const LICENCE = /^[A-Za-z0-9][A-Za-z0-9.\-/ ]{3,23}$/;

export function checkRelease(input: ReleaseInput): ReleaseCheck {
  if (input.role !== "certifying") {
    return { ok: false, error: `Only certifying staff can release a work order. ${roleNoun(input.role)} cannot release.` };
  }
  if (input.state !== "awaiting_inspection") {
    return { ok: false, error: "Only a job awaiting inspection can be released." };
  }
  const licence = input.licence.trim();
  if (!licence) return { ok: false, error: "Enter the licence number you are releasing under." };
  if (!LICENCE.test(licence)) {
    return { ok: false, error: "A licence number is 4 to 24 characters: letters, digits, dots, dashes or slashes." };
  }
  if (!input.attestation) return { ok: false, error: "Tick the attestation before releasing." };
  if (input.outcome !== "rectified" && input.outcome !== "deferred") {
    return { ok: false, error: "Say what happened to the defect: rectified, or deferred under the MEL." };
  }
  if (input.outcome === "deferred") {
    if (!input.melDue) return { ok: false, error: "A deferred defect needs the date the MEL runs out." };
    if (input.today && input.melDue <= input.today) {
      return { ok: false, error: "The MEL due date must be after today." };
    }
  }
  return { ok: true, licence };
}

export const ATTESTATION =
  "I certify this work was carried out as recorded and the aircraft is fit for release.";
