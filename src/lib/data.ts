import { getDb, type Aircraft, type Defect, type HourLog } from "./db";

export const SEED_AIRCRAFT: Aircraft[] = [
  { tail: "G-OLNT", type: "ATR 72-600", hours: 18422.4, cycles: 14210, aCheckDueHours: 18500, aCheckDueDate: "2026-12-27", status: "serviceable" },
  { tail: "G-OLNX", type: "ATR 72-600", hours: 21108.9, cycles: 16322, aCheckDueHours: 21150, aCheckDueDate: "2026-12-19", status: "check" },
  { tail: "G-OLNZ", type: "ATR 42-600", hours: 9841.2, cycles: 8104, aCheckDueHours: 10000, aCheckDueDate: "2027-01-14", status: "serviceable" },
  { tail: "G-OMBA", type: "Dash 8-400", hours: 27655.7, cycles: 22018, aCheckDueHours: 27700, aCheckDueDate: "2026-12-16", status: "aog" },
];

export const SEED_DEFECTS: Defect[] = [
  { tail: "G-OMBA", ref: "DEF-0412", title: "Right main gear door rigging out of tolerance", severity: "A", raisedAt: "2026-12-14", status: "open" },
  { tail: "G-OLNX", ref: "DEF-0409", title: "Cabin pressure controller intermittent fault code 2-14", severity: "B", raisedAt: "2026-12-13", status: "deferred", melDue: "2026-12-20" },
  { tail: "G-OLNT", ref: "DEF-0407", title: "No.2 engine oil consumption above trend", severity: "C", raisedAt: "2026-12-12", status: "open" },
  { tail: "G-OLNZ", ref: "DEF-0401", title: "Left windshield heat element replaced, ops check sat", severity: "C", raisedAt: "2026-12-09", status: "closed" },
];

export async function ensureSeed() {
  const db = await getDb();
  if (!db) return;
  const aircraft = db.collection<Aircraft>("aircraft");
  if ((await aircraft.countDocuments()) === 0) {
    await aircraft.insertMany(SEED_AIRCRAFT);
    await db.collection<Defect>("defects").insertMany(SEED_DEFECTS);
    await db.collection<HourLog>("hourLogs").insertMany(
      SEED_AIRCRAFT.map((a) => ({ tail: a.tail, at: new Date().toISOString(), hours: a.hours, cycles: a.cycles, by: "line" }))
    );
  }
}

export async function fleet(): Promise<Aircraft[]> {
  const db = await getDb();
  if (!db) return SEED_AIRCRAFT;
  await ensureSeed();
  return db.collection<Aircraft>("aircraft").find().sort({ tail: 1 }).toArray();
}

export async function aircraftByTail(tail: string): Promise<Aircraft | null> {
  const db = await getDb();
  if (!db) return SEED_AIRCRAFT.find((a) => a.tail === tail) ?? null;
  await ensureSeed();
  return db.collection<Aircraft>("aircraft").findOne({ tail });
}

export async function defectsFor(tail?: string): Promise<Defect[]> {
  const db = await getDb();
  if (!db) return SEED_DEFECTS.filter((d) => !tail || d.tail === tail);
  await ensureSeed();
  return db.collection<Defect>("defects").find(tail ? { tail } : {}).sort({ raisedAt: -1 }).toArray();
}

export async function hourLogs(tail: string): Promise<HourLog[]> {
  const db = await getDb();
  if (!db) return [];
  return db.collection<HourLog>("hourLogs").find({ tail }).sort({ at: -1 }).limit(8).toArray();
}
