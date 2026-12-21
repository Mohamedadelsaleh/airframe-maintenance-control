import { getDb, ensureIndexes, type Aircraft, type Defect, type HourLog, type Owned, type SessionDoc } from "./db";
import { SESSION_REFRESH_MS, SESSION_TTL_MS, getSessionId } from "./session";

export const SEED_AIRCRAFT: Aircraft[] = [
  { tail: "G-OLNT", type: "ATR 72-600", hours: 18422.4, cycles: 14210, aCheckDueHours: 18500, aCheckDueDate: "2026-12-27", status: "serviceable" },
  { tail: "G-OLNX", type: "ATR 72-600", hours: 21108.9, cycles: 16322, aCheckDueHours: 21150, aCheckDueDate: "2026-12-19", status: "check" },
  { tail: "G-OLNZ", type: "ATR 42-600", hours: 9841.2, cycles: 8104, aCheckDueHours: 10000, aCheckDueDate: "2027-01-14", status: "serviceable" },
  { tail: "G-OMBA", type: "Dash 8-400", hours: 27655.7, cycles: 22018, aCheckDueHours: 27700, aCheckDueDate: "2026-12-16", status: "aog" },
];

export const SEED_DEFECTS: Defect[] = [
  { tail: "G-OMBA", ref: "DEF-0412", title: "Right main gear door rigging out of tolerance", severity: "A", raisedAt: "2026-12-14", status: "open", raisedBy: "seed", raisedByRole: "seed data" },
  { tail: "G-OLNX", ref: "DEF-0409", title: "Cabin pressure controller intermittent fault code 2-14", severity: "B", raisedAt: "2026-12-13", status: "deferred", melDue: "2026-12-20", raisedBy: "seed", raisedByRole: "seed data" },
  { tail: "G-OLNT", ref: "DEF-0407", title: "No.2 engine oil consumption above trend", severity: "C", raisedAt: "2026-12-12", status: "open", raisedBy: "seed", raisedByRole: "seed data" },
  { tail: "G-OLNZ", ref: "DEF-0401", title: "Left windshield heat element replaced, ops check sat", severity: "C", raisedAt: "2026-12-09", status: "closed", raisedBy: "seed", raisedByRole: "seed data" },
];

export type Scope = { owner: string; db: NonNullable<Awaited<ReturnType<typeof getDb>>> };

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

  const aircraft = db.collection<Aircraft & Owned>("aircraft");
  if ((await aircraft.countDocuments({ owner })) > 0) return;

  // Unique per-owner keys make a duplicate clone impossible if two requests race here.
  await aircraft.insertMany(
    SEED_AIRCRAFT.map((a) => ({ ...a, owner, expiresAt })),
    { ordered: false }
  ).catch(() => undefined);
  await db.collection<Defect & Owned>("defects").insertMany(
    SEED_DEFECTS.map((d) => ({ ...d, owner, expiresAt })),
    { ordered: false }
  ).catch(() => undefined);
  await db.collection<HourLog & Owned>("hourLogs").insertMany(
    SEED_AIRCRAFT.map((a) => ({ tail: a.tail, at: now.toISOString(), hours: a.hours, cycles: a.cycles, by: "seed", byRole: "seed data", owner, expiresAt })),
    { ordered: false }
  ).catch(() => undefined);

  await sessions.updateOne({ _id: owner }, { $set: { seededAt: now } }).catch(() => undefined);
}

export async function fleet(): Promise<Aircraft[]> {
  const s = await scope();
  if (!s) return SEED_AIRCRAFT;
  return s.db.collection<Aircraft & Owned>("aircraft").find({ owner: s.owner }).sort({ tail: 1 }).toArray();
}

export async function aircraftByTail(tail: string): Promise<Aircraft | null> {
  const s = await scope();
  if (!s) return SEED_AIRCRAFT.find((a) => a.tail === tail) ?? null;
  return s.db.collection<Aircraft & Owned>("aircraft").findOne({ owner: s.owner, tail });
}

export async function defectsFor(tail?: string): Promise<Defect[]> {
  const s = await scope();
  if (!s) return SEED_DEFECTS.filter((d) => !tail || d.tail === tail);
  return s.db
    .collection<Defect & Owned>("defects")
    .find(tail ? { owner: s.owner, tail } : { owner: s.owner })
    .sort({ raisedAt: -1 })
    .toArray();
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
