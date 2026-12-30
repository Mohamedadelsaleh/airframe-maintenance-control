import type { WorkOrderState } from "./db";
import type { Role } from "./user-token";
import { roleNoun } from "./release";

/** The one path a work order travels. Nothing skips a state. */
export const STATE_ORDER: WorkOrderState[] = ["open", "in_work", "awaiting_inspection", "released"];

export const STATE_LABEL: Record<WorkOrderState, string> = {
  open: "Open",
  in_work: "In work",
  awaiting_inspection: "Awaiting inspection",
  released: "Released",
};

/** The verb on the button that moves a work order into the next state. */
export const ADVANCE_LABEL: Record<WorkOrderState, string> = {
  open: "Start work",
  in_work: "Send for inspection",
  awaiting_inspection: "Release",
  released: "Released",
};

/**
 * Which role may make which move. An engineer takes a job into work and hands it to inspection;
 * releasing it is certifying staff's signature and nobody else's. A planner plans and assigns.
 */
const ALLOWED: Record<WorkOrderState, Role[]> = {
  open: ["engineer"],
  in_work: ["engineer"],
  awaiting_inspection: ["certifying"],
  released: [],
};

export function nextState(state: WorkOrderState): WorkOrderState | null {
  const i = STATE_ORDER.indexOf(state);
  return i >= 0 && i < STATE_ORDER.length - 1 ? STATE_ORDER[i + 1] : null;
}

export function canAdvance(role: Role, state: WorkOrderState): boolean {
  return ALLOWED[state].includes(role);
}

/** The message a refused move gets, so the refusal says who could have made it. */
export function refusalMessage(role: Role, from: WorkOrderState, to: WorkOrderState): string {
  if (to === "released" && role !== "certifying") {
    return "Only certifying staff can release a work order. An engineer cannot release.";
  }
  if (from === "open" && role === "planner") {
    return "Starting work is the engineer's move. A planner raises and assigns.";
  }
  return `${roleNoun(role)} cannot move a work order from ${STATE_LABEL[from].toLowerCase()} to ${STATE_LABEL[to].toLowerCase()}.`;
}
