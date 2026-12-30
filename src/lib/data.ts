import {
  getDb,
  ensureIndexes,
  type Aircraft,
  type Defect,
  type HourLog,
  type Owned,
  type SessionDoc,
  type AuditEntry,
  type WorkOrder,
  type WorkOrderState,
} from "./db";
import { auditFor } from "./audit";
import { SESSION_REFRESH_MS, SESSION_TTL_MS, getSessionId } from "./session";
import { isoDay } from "./due";

/** The demo fleet, written as day offsets so it stays plausible on any date it is seeded. */
const AIRCRAFT_TEMPLATE: (Omit<Aircraft, "aCheckDueDate"> & { dueInDays: number })[] = [
  { tail: "G-OLNT", type: "ATR 72-600", hours: 18422.4, cycles: 14210, aCheckDueHours: 18500, dueInDays: 1, status: "serviceable" },
  { tail: "G-OLNX", type: "ATR 72-600", hours: 21108.9, cycles: 16322, aCheckDueHours: 21150, dueInDays: -7, status: "check" },
  { tail: "G-OLNZ", type: "ATR 42-600", hours: 9841.2, cycles: 8104, aCheckDueHours: 10000, dueInDays: 19, status: "serviceable" },
  { tail: "G-OMBA", type: "Dash 8-400", hours: 27655.7, cycles: 22018, aCheckDueHours: 27700, dueInDays: -10, status: "aog" },
];

const DEFECT_TEMPLATE: (Omit<Defect, "raisedAt" | "melDue"> & { raisedInDays: number; melInDays?: number })[] = [
  { tail: "G-OMBA", ref: "DEF-0413", title: "Left engine fire-detection loop harness chafed at the pylon", severity: "A", raisedInDays: -9, status: "open", raisedBy: "seed", raisedByRole: "seed data" },
  { tail: "G-OMBA", ref: "DEF-0412", title: "Right main gear door rigging out of tolerance", severity: "A", raisedInDays: -12, status: "open", raisedBy: "seed", raisedByRole: "seed data" },
  { tail: "G-OLNX", ref: "DEF-0409", title: "Cabin pressure controller intermittent fault code 2-14", severity: "B", raisedInDays: -13, melInDays: -6, status: "deferred", raisedBy: "seed", raisedByRole: "seed data" },
  { tail: "G-OLNT", ref: "DEF-0407", title: "No.2 engine oil consumption above trend", severity: "C", raisedInDays: -14, status: "open", raisedBy: "seed", raisedByRole: "seed data" },
  { tail: "G-OLNZ", ref: "DEF-0401", title: "Left windshield heat element replaced, ops check sat", severity: "C", raisedInDays: -17, status: "closed", raisedBy: "seed", raisedByRole: "seed data" },
];

/** A demo aircraft row carries the offset it was built from, so its due date can be re-anchored later. */
export type SeedAircraft = Aircraft & { seedDueInDays?: number };
export type SeedDefect = Defect & { seedRaisedInDays?: number; seedMelInDays?: number };

export function seedAircraft(now: Date = new Date()): SeedAircraft[] {
  return AIRCRAFT_TEMPLATE.map(({ dueInDays, ...a }) => ({ ...a, aCheckDueDate: isoDay(now, dueInDays), seedDueInDays: dueInDays }));
}

export function seedDefects(now: Date = new Date()): SeedDefect[] {
  return DEFECT_TEMPLATE.map(({ raisedInDays, melInDays, ...d }) => ({
    ...d,
    raisedAt: isoDay(now, raisedInDays),
    ...(melInDays === undefined ? {} : { melDue: isoDay(now, melInDays) }),
    seedRaisedInDays: raisedInDays,
    ...(melInDays === undefined ? {} : { seedMelInDays: melInDays }),
  }));
}

/**
 * Keeps a demo fleet plausible as the calendar moves: every seeded row is re-anchored to the
 * offset it was built from, once a day. Only the dates move, so a visitor's own logged hours,
 * raised defects and status changes survive.
 */
export async function refreshSeedDates(owner: string, db: Scope["db"], now: Date = new Date()): Promise<void> {
  const aircraft = db.collection<SeedAircraft & Owned>("aircraft");
  const rows = await aircraft.find({ owner }).toArray();
  const aircraftFixes = rows
    .filter((r) => typeof r.seedDueInDays === "number" && r.aCheckDueDate !== isoDay(now, r.seedDueInDays))
    .map((r) => aircraft.updateOne({ owner, tail: r.tail }, { $set: { aCheckDueDate: isoDay(now, r.seedDueInDays as number) } }));
  if (aircraftFixes.length) await Promise.all(aircraftFixes);

  const defects = db.collection<SeedDefect & Owned>("defects");
  const drows = await defects.find({ owner }).toArray();
  const defectFixes: Promise<unknown>[] = [];
  for (const d of drows) {
    const set: Partial<Defect> = {};
    if (typeof d.seedRaisedInDays === "number") set.raisedAt = isoDay(now, d.seedRaisedInDays);
    if (typeof d.seedMelInDays === "number") set.melDue = isoDay(now, d.seedMelInDays);
    if (!Object.keys(set).length) continue;
    const unchanged = set.raisedAt === d.raisedAt && (set.melDue === undefined || set.melDue === d.melDue);
    if (unchanged) continue;
    defectFixes.push(defects.updateOne({ owner, ref: d.ref }, { $set: set }));
  }
  if (defectFixes.length) await Promise.all(defectFixes);
}

/** The demo work orders: one per state, so every screen has something real to show. */
const WORK_ORDER_TEMPLATE: Array<{
  tail: string;
  defectRef: string | null;
  title: string;
  state: WorkOrderState;
  assignedTo: string | null;
  assignedToName: string | null;
  raisedInDays: number;
}> = [
  { tail: "G-OMBA", defectRef: "DEF-0412", title: "Rig the right main gear door and prove the clearance", state: "in_work", assignedTo: "engineer@airframe.demo", assignedToName: "Tomas Reiner", raisedInDays: -11 },
  { tail: "G-OLNX", defectRef: "DEF-0409", title: "Swap the cabin pressure controller and run the leak check", state: "awaiting_inspection", assignedTo: "engineer@airframe.demo", assignedToName: "Tomas Reiner", raisedInDays: -12 },
  { tail: "G-OMBA", defectRef: "DEF-0413", title: "Replace the chafed fire-detection loop and prove the circuit", state: "awaiting_inspection", assignedTo: "engineer@airframe.demo", assignedToName: "Tomas Reiner", raisedInDays: -8 },
  { tail: "G-OMBA", defectRef: null, title: "A-check package: 500 hour items", state: "open", assignedTo: null, assignedToName: null, raisedInDays: -2 },
  { tail: "G-OLNZ", defectRef: "DEF-0401", title: "Left windshield heat element replacement, ops check", state: "released", assignedTo: "engineer@airframe.demo", assignedToName: "Tomas Reiner", raisedInDays: -17 },
];

export type Scope = { owner: string; db: NonNullable<Awaited<ReturnType<typeof getDb>>> };

/**
 * The demo work orders, written for a session that has none. A session made before this week has
 * aircraft but no work orders, so the module would open empty for everyone who visited earlier;
 * this backfills it once, and never touches a session that already has some.
 */
async function seedWorkOrders(
  owner: string,
  db: Scope["db"],
  now: Date,
  expiresAt: Date
): Promise<void> {
  const workOrders = db.collection<WorkOrder & Owned>("workOrders");
  if ((await workOrders.countDocuments({ owner })) > 0) return;

  const defectRefs = new Set(
    (await db.collection<Defect & Owned>("defects").find({ owner }).project<{ ref: string }>({ ref: 1, _id: 0 }).toArray()).map(
      (d) => d.ref
    )
  );
  const template = WORK_ORDER_TEMPLATE.filter((w) => !w.defectRef || defectRefs.has(w.defectRef));
  const rows = template.map((w, i) => {
    const at = new Date(now.getTime() + w.raisedInDays * 86400000).toISOString();
    const events: WorkOrder["events"] = [{ at, by: "seed", role: "seed data", kind: "raised" }];
    if (w.state !== "open") events.push({ at, by: "Tomas Reiner", role: "Engineer", kind: "state", from: "open", to: "in_work" });
    if (w.state === "awaiting_inspection" || w.state === "released")
      events.push({ at, by: "Tomas Reiner", role: "Engineer", kind: "state", from: "in_work", to: "awaiting_inspection" });
    if (w.state === "released")
      events.push({ at, by: "Aisha Kamel", role: "Certifying staff", kind: "state", from: "awaiting_inspection", to: "released" });
    return {
      ref: `WO-${String(i + 1).padStart(4, "0")}`,
      seq: i + 1,
      tail: w.tail,
      defectRef: w.defectRef,
      title: w.title,
      state: w.state,
      assignedTo: w.assignedTo,
      assignedToName: w.assignedToName,
      raisedBy: "seed",
      raisedByRole: "seed data",
      createdAt: at,
      updatedAt: at,
      events,
      owner,
      expiresAt,
    };
  });
  await workOrders.insertMany(rows, { ordered: false }).catch(() => undefined);
  await db
    .collection<{ _id: string; seq: number }>("counters")
    .updateOne({ _id: owner }, { $max: { seq: rows.length } }, { upsert: true })
    .catch(() => undefined);
}


export function expiryFrom(now: Date = new Date()): Date {
  return new Date(now.getTime() + SESSION_TTL_MS);
}

/**
 * Resolves the visitor's scope. Returns null when there is no database or no signed
 * session, in which case callers serve the read-only seed.
 */
export async function scope(): Promise<Scope | null> {
  const db = await getDb();
  if (!db) return null;
  const owner = await getSessionId();
  if (!owner) return null;
  await ensureIndexes(db);
  await ensureSeed(owner, db);
  return { owner, db };
}

/** Gives a session its own copy of the demo fleet the first time it is seen, and keeps it alive. */
export async function ensureSeed(owner: string, db: Scope["db"]): Promise<void> {
  const now = new Date();
  const expiresAt = expiryFrom(now);
  const sessions = db.collection<SessionDoc>("sessions");
  const existing = await sessions.findOne({ _id: owner });

  if (!existing) {
    await sessions
      .updateOne({ _id: owner }, { $setOnInsert: { createdAt: now, expiresAt } }, { upsert: true })
      .catch(() => undefined);
  } else if (existing.expiresAt.getTime() - now.getTime() < SESSION_TTL_MS - SESSION_REFRESH_MS) {
    await sessions.updateOne({ _id: owner }, { $set: { expiresAt } });
  }

  const today = isoDay(now, 0);
  const aircraft = db.collection<SeedAircraft & Owned>("aircraft");
  if ((await aircraft.countDocuments({ owner })) > 0) {
    if (!existing || existing.seedDay !== today) {
      await refreshSeedDates(owner, db, now).catch(() => undefined);
      await sessions.updateOne({ _id: owner }, { $set: { seedDay: today } }).catch(() => undefined);
    }
    await seedWorkOrders(owner, db, now, expiresAt).catch(() => undefined);
    return;
  }

  // Unique per-owner keys make a duplicate clone impossible if two requests race here.
  await aircraft.insertMany(
    seedAircraft(now).map((a) => ({ ...a, owner, expiresAt })),
    { ordered: false }
  ).catch(() => undefined);
  await db.collection<Defect & Owned>("defects").insertMany(
    seedDefects(now).map((d) => ({ ...d, owner, expiresAt })),
    { ordered: false }
  ).catch(() => undefined);
  await seedWorkOrders(owner, db, now, expiresAt);

  await db.collection<HourLog & Owned>("hourLogs").insertMany(
    seedAircraft(now).map((a) => ({ tail: a.tail, at: now.toISOString(), hours: a.hours, cycles: a.cycles, by: "seed", byRole: "seed data", owner, expiresAt })),
    { ordered: false }
  ).catch(() => undefined);

  await sessions.updateOne({ _id: owner }, { $set: { seededAt: now, seedDay: today } }).catch(() => undefined);
}

export async function fleet(): Promise<Aircraft[]> {
  const s = await scope();
  if (!s) return seedAircraft();
  return s.db.collection<Aircraft & Owned>("aircraft").find({ owner: s.owner }).sort({ tail: 1 }).toArray();
}

export async function aircraftByTail(tail: string): Promise<Aircraft | null> {
  const s = await scope();
  if (!s) return seedAircraft().find((a) => a.tail === tail) ?? null;
  return s.db.collection<Aircraft & Owned>("aircraft").findOne({ owner: s.owner, tail });
}

export async function defectsFor(tail?: string): Promise<Defect[]> {
  const s = await scope();
  if (!s) return seedDefects().filter((d) => !tail || d.tail === tail);
  return s.db
    .collection<Defect & Owned>("defects")
    .find(tail ? { owner: s.owner, tail } : { owner: s.owner })
    .sort({ raisedAt: -1 })
    .toArray();
}

/** Oldest first: a work order that has been open longest is the one to look at. */
export async function workOrders(): Promise<WorkOrder[]> {
  const s = await scope();
  if (!s) return [];
  return s.db.collection<WorkOrder & Owned>("workOrders").find({ owner: s.owner }).sort({ createdAt: 1 }).toArray();
}

export async function workOrderByRef(ref: string): Promise<WorkOrder | null> {
  const s = await scope();
  if (!s) return null;
  return s.db.collection<WorkOrder & Owned>("workOrders").findOne({ owner: s.owner, ref });
}

export async function workOrdersFor(tail: string): Promise<WorkOrder[]> {
  const s = await scope();
  if (!s) return [];
  return s.db
    .collection<WorkOrder & Owned>("workOrders")
    .find({ owner: s.owner, tail })
    .sort({ createdAt: 1 })
    .toArray();
}

/** defectRef -> work order ref, so a defect can show the job it became. */
export async function workOrdersByDefect(): Promise<Record<string, string>> {
  const s = await scope();
  if (!s) return {};
  const rows = await s.db
    .collection<WorkOrder & Owned>("workOrders")
    .find({ owner: s.owner, defectRef: { $ne: null } })
    .project<{ defectRef: string; ref: string }>({ defectRef: 1, ref: 1, _id: 0 })
    .toArray();
  return Object.fromEntries(rows.filter((r) => r.defectRef).map((r) => [r.defectRef, r.ref]));
}

/** The engineers a planner can assign a job to. */
export async function engineers(): Promise<Array<{ email: string; name: string }>> {
  const s = await scope();
  if (!s) return [];
  return s.db
    .collection<{ email: string; name: string; role: string }>("users")
    .find({ role: "engineer" })
    .project<{ email: string; name: string }>({ email: 1, name: 1, _id: 0 })
    .toArray();
}

export async function tailHistory(tail: string): Promise<AuditEntry[]> {
  const s = await scope();
  if (!s) return [];
  return auditFor(s.db, s.owner, tail);
}

export async function hourLogs(tail: string): Promise<HourLog[]> {
  const s = await scope();
  if (!s) return [];
  return s.db
    .collection<HourLog & Owned>("hourLogs")
    .find({ owner: s.owner, tail })
    .sort({ at: -1 })
    .limit(8)
    .toArray();
}
