"use server";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import {
  getDb,
  ensureIndexes,
  type Aircraft,
  type Defect,
  type HourLog,
  type Owned,
  type WorkOrder,
  type WorkOrderState,
  type AuditEntry,
} from "@/lib/db";
import { getSessionId } from "@/lib/session";
import { expiryFrom } from "@/lib/data";
import {
  DEMO_PASSWORD,
  ROLE_LABEL,
  USER_COOKIE,
  attachUserToSession,
  currentUser,
  findUserByEmail,
  hashPassword,
  signUserCookie,
  verifyPassword,
  type CurrentUser,
  type Role,
  type UserDoc,
} from "@/lib/auth";
import { userCookieOptions } from "@/lib/user-token";
import type { FormState } from "@/lib/form-state";
import { appendAudit } from "@/lib/audit";
import { ATTESTATION, checkRelease, type ReleaseOutcome } from "@/lib/release";
import { STATE_LABEL, nextState, canAdvance, refusalMessage } from "@/lib/work-orders";

const SEVERITIES = ["A", "B", "C", "D"] as const;
type Severity = (typeof SEVERITIES)[number];

/** A dummy hash so a missing account costs the same time as a wrong password. */
let dummy: Promise<{ salt: string; hash: string; params: string }> | null = null;
async function dummyHash() {
  if (!dummy) dummy = hashPassword(DEMO_PASSWORD);
  return dummy;
}

export async function signIn(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const raw = String(formData.get("next") ?? "/");
  const target = raw.startsWith("/") && !raw.startsWith("//") ? raw : "/";

  const user = await findUserByEmail(email);
  let ok = false;
  if (user) {
    ok = await verifyPassword(password, user);
  } else {
    const d = await dummyHash();
    await verifyPassword(password, { email, name: "", role: "planner", ...d } as UserDoc);
  }

  if (!user || !ok) {
    redirect(`/sign-in?error=1&next=${encodeURIComponent(target)}`);
  }
  const account: UserDoc = user;

  const jar = await cookies();
  jar.set(
    USER_COOKIE,
    await signUserCookie({ email: account.email, name: account.name, role: account.role }),
    userCookieOptions()
  );
  await attachUserToSession(account.email);
  redirect(target);
}

export async function signOut() {
  const jar = await cookies();
  jar.delete(USER_COOKIE);
  // Revocation is server-side: the session record no longer carries a user.
  await attachUserToSession(null);
  redirect("/sign-in");
}

/**
 * The scope is derived here, inside the action, from the signed cookie only.
 * A request without a valid signature cannot read or write any session's data.
 */
async function writableScope() {
  const owner = await getSessionId();
  if (!owner) return null;
  const db = await getDb();
  if (!db) return null;
  await ensureIndexes(db);
  return { owner, db };
}

/**
 * Identity first, then the roles the action was built for. A refusal comes back as a message the
 * form shows, not as a thrown error the page swallows.
 */
async function gate(roles: readonly Role[]): Promise<{ user: CurrentUser } | { error: string }> {
  const user = await currentUser();
  if (!user) redirect("/sign-in");
  if (!roles.includes(user.role)) {
    return {
      error: `This needs the ${roles.map((r) => ROLE_LABEL[r]).join(" or ")} role. You are signed in as ${ROLE_LABEL[user.role]}.`,
    };
  }
  return { user };
}

export async function logHours(_prev: FormState, formData: FormData): Promise<FormState> {
  const g = await gate(["engineer", "planner"]);
  if ("error" in g) return { error: g.error };
  const user = g.user;

  const s = await writableScope();
  if (!s) return { error: "No database is configured, so nothing can be saved. The fleet you see is the seed." };

  const tail = String(formData.get("tail") ?? "").trim();
  const rawHours = String(formData.get("hours") ?? "").trim();
  const rawCycles = String(formData.get("cycles") ?? "").trim();
  const hours = Number(rawHours);
  const cycles = Number(rawCycles);

  if (!tail) return { error: "Choose an aircraft first." };
  if (!rawHours || !Number.isFinite(hours)) return { error: "Enter the hours flown as a number." };
  if (hours <= 0) return { error: "Hours must be greater than 0." };
  if (hours > 1000) return { error: "More than 1,000 hours in one entry is a typo. Check the figure." };
  if (!rawCycles || !Number.isFinite(cycles)) return { error: "Enter the cycles as a number." };
  if (cycles < 0) return { error: "Cycles cannot be negative." };
  if (cycles > 10000) return { error: "More than 10,000 cycles in one entry is a typo. Check the figure." };

  const aircraft = s.db.collection<Aircraft & Owned>("aircraft");
  const owned = await aircraft.findOne({ owner: s.owner, tail }, { projection: { _id: 1 } });
  if (!owned) return { error: "That tail is not in your copy of the fleet." };

  const expiresAt = expiryFrom();
  await s.db.collection<HourLog & Owned>("hourLogs").insertOne({
    tail,
    at: new Date().toISOString(),
    hours,
    cycles: Math.round(cycles),
    by: user.name,
    byRole: ROLE_LABEL[user.role],
    owner: s.owner,
    expiresAt,
  });
  await aircraft.updateOne({ owner: s.owner, tail }, { $inc: { hours, cycles: Math.round(cycles) }, $set: { expiresAt } });
  revalidatePath(`/tail/${tail}`);
  revalidatePath("/");
  return { ok: `Logged ${hours} h and ${Math.round(cycles)} cycles on ${tail}.` };
}

export async function raiseDefect(_prev: FormState, formData: FormData): Promise<FormState> {
  const g = await gate(["engineer", "certifying"]);
  if ("error" in g) return { error: g.error };
  const user = g.user;

  const s = await writableScope();
  if (!s) return { error: "No database is configured, so nothing can be saved. The fleet you see is the seed." };

  const tail = String(formData.get("tail") ?? "").trim();
  const title = String(formData.get("title") ?? "").trim().slice(0, 160);
  const raw = String(formData.get("severity") ?? "C");
  const severity = (SEVERITIES as readonly string[]).includes(raw) ? (raw as Severity) : null;

  if (!tail) return { error: "Choose an aircraft first." };
  if (!title) return { error: "Description is required. Say what is wrong in one line." };
  if (!severity) return { error: "Choose a severity from A to D." };

  const aircraft = s.db.collection<Aircraft & Owned>("aircraft");
  const owned = await aircraft.findOne({ owner: s.owner, tail }, { projection: { _id: 1 } });
  if (!owned) return { error: "That tail is not in your copy of the fleet." };

  const defects = s.db.collection<Defect & Owned>("defects");
  const expiresAt = expiryFrom();
  let raised: string | null = null;

  // The ref counter is per session, and the unique owner+ref key makes a collision safe to retry.
  for (let attempt = 0; attempt < 5; attempt++) {
    const count = await defects.countDocuments({ owner: s.owner });
    const ref = `DEF-${String(420 + count + attempt).padStart(4, "0")}`;
    try {
      await defects.insertOne({
        tail,
        ref,
        title,
        severity,
        raisedAt: new Date().toISOString().slice(0, 10),
        status: "open",
        raisedBy: user.name,
        raisedByRole: ROLE_LABEL[user.role],
        owner: s.owner,
        expiresAt,
      });
      raised = ref;
      break;
    } catch (err) {
      const code = (err as { code?: number }).code;
      if (code !== 11000 || attempt === 4) return { error: "The defect could not be saved. Try again." };
    }
  }

  if (severity === "A") {
    await aircraft.updateOne({ owner: s.owner, tail }, { $set: { status: "aog", expiresAt } });
  }
  revalidatePath(`/tail/${tail}`);
  revalidatePath("/defects");
  revalidatePath("/");
  return { ok: `${raised} raised on ${tail}${severity === "A" ? ", and the aircraft is on ground." : "."}` };
}

/**
 * Work order numbering is the server's: monotonic per copy of the fleet, never reused. The counter
 * is the fast path; if it cannot be written for any reason, the highest existing number plus one is
 * used instead, because a numbering fault must never take the action down with it.
 */
async function nextWorkOrderSeq(owner: string, db: NonNullable<Awaited<ReturnType<typeof getDb>>>): Promise<number> {
  const highest = async () => {
    const top = await db
      .collection<WorkOrder & Owned>("workOrders")
      .find({ owner })
      .sort({ seq: -1 })
      .limit(1)
      .next();
    return (top?.seq ?? 0) + 1;
  };

  try {
    const counters = db.collection<{ _id: string; seq: number }>("counters");
    const res = (await counters.findOneAndUpdate(
      { _id: owner },
      { $inc: { seq: 1 } },
      { upsert: true, returnDocument: "after" }
    )) as unknown as { seq?: number; value?: { seq?: number } } | null;
    const seq = res?.seq ?? res?.value?.seq;
    if (typeof seq === "number" && seq > 0) return seq;
  } catch {
    // fall through to the record itself
  }
  return highest();
}

export async function raiseWorkOrder(_prev: FormState, formData: FormData): Promise<FormState> {
  const g = await gate(["planner", "certifying"]);
  if ("error" in g) return { error: g.error };
  const user = g.user;

  const s = await writableScope();
  if (!s) return { error: "No database is configured, so nothing can be saved." };

  const tail = String(formData.get("tail") ?? "").trim();
  const title = String(formData.get("title") ?? "").trim().slice(0, 160);
  const defectRef = String(formData.get("defectRef") ?? "").trim() || null;

  if (!tail) return { error: "Choose an aircraft first." };
  if (!title) return { error: "Say what the job is in one line." };

  const aircraft = s.db.collection<Aircraft & Owned>("aircraft");
  if (!(await aircraft.findOne({ owner: s.owner, tail }, { projection: { _id: 1 } }))) {
    return { error: "That tail is not in your copy of the fleet." };
  }

  if (defectRef) {
    const defect = await s.db.collection<Defect & Owned>("defects").findOne({ owner: s.owner, ref: defectRef });
    if (!defect) return { error: "That defect is not in your copy of the register." };
    const existing = await s.db
      .collection<WorkOrder & Owned>("workOrders")
      .findOne({ owner: s.owner, defectRef });
    if (existing) return { error: `${defectRef} is already work order ${existing.ref}.` };
  }

  const now = new Date().toISOString();
  const expiresAt = expiryFrom();
  for (let attempt = 0; attempt < 5; attempt++) {
    const seq = await nextWorkOrderSeq(s.owner, s.db);
    const ref = `WO-${String(seq).padStart(4, "0")}`;
    try {
      await s.db.collection<WorkOrder & Owned>("workOrders").insertOne({
        ref,
        seq,
        tail,
        defectRef,
        title,
        state: "open",
        assignedTo: null,
        assignedToName: null,
        raisedBy: user.name,
        raisedByRole: ROLE_LABEL[user.role],
        createdAt: now,
        updatedAt: now,
        events: [{ at: now, by: user.name, role: ROLE_LABEL[user.role], kind: "raised" }],
        owner: s.owner,
        expiresAt,
      });
      await appendAudit(s.db, s.owner, {
        at: now,
        kind: "wo.raised",
        tail,
        woRef: ref,
        defectRef,
        actor: user.name,
        actorEmail: user.email,
        role: ROLE_LABEL[user.role],
        summary: `${ref} raised on ${tail}${defectRef ? ` from ${defectRef}` : ""}: ${title}`,
      }, expiresAt);
      revalidatePath("/work-orders");
      revalidatePath(`/tail/${tail}`);
      revalidatePath("/defects");
      return { ok: `${ref} raised on ${tail}${defectRef ? ` from ${defectRef}` : ""}.` };
    } catch (err) {
      const code = (err as { code?: number }).code;
      if (code !== 11000) {
        console.error("raiseWorkOrder failed", err);
        return { error: "The work order could not be saved. Nothing was created; try again." };
      }
      if (attempt === 4) return { error: "The work order could not be saved. Nothing was created; try again." };
    }
  }
  return { error: "The work order could not be saved. Nothing was created; try again." };
}

export async function assignWorkOrder(_prev: FormState, formData: FormData): Promise<FormState> {
  const g = await gate(["planner", "certifying"]);
  if ("error" in g) return { error: g.error };
  const user = g.user;

  const s = await writableScope();
  if (!s) return { error: "No database is configured, so nothing can be saved." };

  const ref = String(formData.get("ref") ?? "").trim();
  const email = String(formData.get("engineer") ?? "").trim().toLowerCase();
  if (!ref) return { error: "Choose a work order." };
  if (!email) return { error: "Choose an engineer to assign it to." };

  const engineer = await s.db
    .collection<{ email: string; name: string; role: string }>("users")
    .findOne({ email, role: "engineer" });
  if (!engineer) return { error: "That account is not an engineer." };

  const workOrders = s.db.collection<WorkOrder & Owned>("workOrders");
  const wo = await workOrders.findOne({ owner: s.owner, ref });
  if (!wo) return { error: "That work order is not in your copy of the fleet." };
  if (wo.state === "released") return { error: `${ref} is released. A released job is closed.` };

  const now = new Date().toISOString();
  await workOrders.updateOne(
    { owner: s.owner, ref },
    {
      $set: { assignedTo: engineer.email, assignedToName: engineer.name, updatedAt: now, expiresAt: expiryFrom() },
      $push: { events: { at: now, by: user.name, role: ROLE_LABEL[user.role], kind: "assigned", to: engineer.name } },
    }
  );
  await appendAudit(s.db, s.owner, {
    at: now,
    kind: "wo.assigned",
    tail: wo.tail,
    woRef: ref,
    defectRef: wo.defectRef ?? null,
    actor: user.name,
    actorEmail: user.email,
    role: ROLE_LABEL[user.role],
    summary: `${ref} assigned to ${engineer.name}`,
  }, expiryFrom());
  revalidatePath("/work-orders");
  revalidatePath(`/tail/${wo.tail}`);
  return { ok: `${ref} assigned to ${engineer.name}.` };
}

export async function advanceWorkOrder(_prev: FormState, formData: FormData): Promise<FormState> {
  const g = await gate(["engineer", "certifying", "planner"]);
  if ("error" in g) return { error: g.error };
  const user = g.user;

  const s = await writableScope();
  if (!s) return { error: "No database is configured, so nothing can be saved." };

  const ref = String(formData.get("ref") ?? "").trim();
  if (!ref) return { error: "Choose a work order." };

  const workOrders = s.db.collection<WorkOrder & Owned>("workOrders");
  const wo = await workOrders.findOne({ owner: s.owner, ref });
  if (!wo) return { error: "That work order is not in your copy of the fleet." };

  const from = wo.state as WorkOrderState;
  const to = nextState(from);
  if (!to) return { error: `${ref} is released. Nothing follows.` };
  if (to === "released") {
    return { error: "Releasing needs a licence and an attestation. Use the release panel on the row." };
  }
  if (!canAdvance(user.role, from)) return { error: refusalMessage(user.role, from, to) };
  if (to === "in_work" && !wo.assignedTo) return { error: `${ref} has no engineer yet. Assign it before work starts.` };

  const now = new Date().toISOString();
  // The state is part of the filter: two people tapping at once cannot both move it.
  const result = await workOrders.updateOne(
    { owner: s.owner, ref, state: from },
    {
      $set: { state: to, updatedAt: now, expiresAt: expiryFrom() },
      $push: { events: { at: now, by: user.name, role: ROLE_LABEL[user.role], kind: "state", from, to } },
    }
  );
  if (!result.modifiedCount) return { error: `${ref} moved while you were looking at it. Reload and try again.` };

  await appendAudit(s.db, s.owner, {
    at: now,
    kind: "wo.state",
    tail: wo.tail,
    woRef: ref,
    defectRef: wo.defectRef ?? null,
    actor: user.name,
    actorEmail: user.email,
    role: ROLE_LABEL[user.role],
    summary: `${ref} moved from ${STATE_LABEL[from].toLowerCase()} to ${STATE_LABEL[to].toLowerCase()}`,
  }, expiryFrom());
  revalidatePath("/work-orders");
  revalidatePath(`/tail/${wo.tail}`);
  revalidatePath("/");
  return { ok: `${ref} is now ${STATE_LABEL[to].toLowerCase()}.` };
}


/**
 * The release: one signature, three records. The job is released, the defect is closed or deferred,
 * and if that was the last open grounding defect the tail returns to service. Each is its own
 * append-only audit entry, because they are three different facts.
 */
export async function releaseWorkOrder(_prev: FormState, formData: FormData): Promise<FormState> {
  const g = await gate(["certifying"]);
  if ("error" in g) return { error: g.error };
  const user = g.user;

  const s = await writableScope();
  if (!s) return { error: "No database is configured, so nothing can be saved." };

  const ref = String(formData.get("ref") ?? "").trim();
  const licenceRaw = String(formData.get("licence") ?? "");
  const attestation = String(formData.get("attestation") ?? "") === "on";
  const outcomeRaw = String(formData.get("outcome") ?? "").trim() as ReleaseOutcome | "";
  const melDue = String(formData.get("melDue") ?? "").trim();

  if (!ref) return { error: "Choose a work order." };

  const workOrders = s.db.collection<WorkOrder & Owned>("workOrders");
  const wo = await workOrders.findOne({ owner: s.owner, ref });
  if (!wo) return { error: "That work order is not in your copy of the fleet." };

  const check = checkRelease({
    role: user.role,
    state: wo.state,
    licence: licenceRaw,
    attestation,
    outcome: outcomeRaw,
    melDue,
    today: new Date().toISOString().slice(0, 10),
  });
  if (!check.ok) return { error: check.error };
  const licence = check.licence;

  const defects = s.db.collection<Defect & Owned>("defects");
  const defect = wo.defectRef ? await defects.findOne({ owner: s.owner, ref: wo.defectRef }) : null;
  if (wo.defectRef && !defect) return { error: `The defect ${wo.defectRef} this job came from is missing.` };

  const now = new Date().toISOString();
  const expiresAt = expiryFrom();

  // The state is part of the filter: two signatures at once cannot both release the same job.
  const released = await workOrders.updateOne(
    { owner: s.owner, ref, state: "awaiting_inspection" },
    {
      $set: {
        state: "released",
        updatedAt: now,
        expiresAt,
        release: {
          at: now,
          by: user.name,
          email: user.email,
          role: ROLE_LABEL[user.role],
          licence,
          attestation: ATTESTATION,
          outcome: outcomeRaw as ReleaseOutcome,
          melDue: outcomeRaw === "deferred" ? melDue : null,
        },
      },
      $push: { events: { at: now, by: user.name, role: ROLE_LABEL[user.role], kind: "released", from: "awaiting_inspection", to: "released" } },
    }
  );
  if (!released.modifiedCount) {
    return { error: `${ref} moved while you were looking at it. Reload and try again.` };
  }

  await appendAudit(s.db, s.owner, {
    at: now,
    kind: "wo.released",
    tail: wo.tail,
    woRef: ref,
    defectRef: wo.defectRef ?? null,
    actor: user.name,
    actorEmail: user.email,
    role: ROLE_LABEL[user.role],
    licence,
    summary: `${ref} released on ${wo.tail} under licence ${licence}`,
  }, expiresAt);

  let tailReturned = false;
  let stillGroundedBy: Defect[] = [];

  if (defect) {
    if (outcomeRaw === "rectified") {
      await defects.updateOne(
        { owner: s.owner, ref: defect.ref },
        { $set: { status: "closed", closedAt: now, closedBy: user.name, closedByLicence: licence, expiresAt } }
      );
      await appendAudit(s.db, s.owner, {
        at: now,
        kind: "defect.closed",
        tail: defect.tail,
        woRef: ref,
        defectRef: defect.ref,
        actor: user.name,
        actorEmail: user.email,
        role: ROLE_LABEL[user.role],
        licence,
        summary: `${defect.ref} rectified and closed: ${defect.title}`,
      }, expiresAt);
    } else {
      await defects.updateOne(
        { owner: s.owner, ref: defect.ref },
        { $set: { status: "deferred", melDue, deferredAt: now, expiresAt } }
      );
      await appendAudit(s.db, s.owner, {
        at: now,
        kind: "defect.deferred",
        tail: defect.tail,
        woRef: ref,
        defectRef: defect.ref,
        actor: user.name,
        actorEmail: user.email,
        role: ROLE_LABEL[user.role],
        licence,
        summary: `${defect.ref} deferred under the MEL until ${melDue}`,
      }, expiresAt);
    }
  }

  // A grounding defect that is closed can return the tail to service, but only when nothing else grounds it.
  if (defect && outcomeRaw === "rectified" && defect.severity === "A") {
    const aircraft = s.db.collection<Aircraft & Owned>("aircraft");
    const tail = await aircraft.findOne({ owner: s.owner, tail: defect.tail });
    if (tail && tail.status === "aog") {
      stillGroundedBy = await defects
        .find({ owner: s.owner, tail: defect.tail, severity: "A", status: { $ne: "closed" }, ref: { $ne: defect.ref } })
        .toArray();
      if (!stillGroundedBy.length) {
        await aircraft.updateOne({ owner: s.owner, tail: defect.tail }, { $set: { status: "serviceable", expiresAt } });
        tailReturned = true;
        await appendAudit(s.db, s.owner, {
          at: now,
          kind: "tail.returned_to_service",
          tail: defect.tail,
          woRef: ref,
          defectRef: defect.ref,
          actor: user.name,
          actorEmail: user.email,
          role: ROLE_LABEL[user.role],
          licence,
          summary: `${defect.tail} returned to service: no open grounding defects`,
        }, expiresAt);
      }
    }
  }

  revalidatePath("/work-orders");
  revalidatePath(`/tail/${wo.tail}`);
  revalidatePath("/");
  revalidatePath("/defects");

  const parts = [`${ref} released under licence ${licence}.`];
  if (defect) {
    parts.push(
      outcomeRaw === "rectified" ? `${defect.ref} closed.` : `${defect.ref} deferred until ${melDue}.`
    );
  }
  if (tailReturned) parts.push(`${wo.tail} returned to service.`);
  else if (stillGroundedBy.length) {
    parts.push(
      `${wo.tail} stays on ground: ${stillGroundedBy.map((d) => `${d.ref} is still open`).join(", ")}.`
    );
  }
  return { ok: parts.join(" ") };
}
