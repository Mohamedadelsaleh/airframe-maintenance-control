"use server";
import { revalidatePath } from "next/cache";
import { getDb, ensureIndexes, type Aircraft, type Defect, type HourLog, type Owned } from "@/lib/db";
import { getSessionId } from "@/lib/session";
import { expiryFrom } from "@/lib/data";

const SEVERITIES = ["A", "B", "C", "D"] as const;
type Severity = (typeof SEVERITIES)[number];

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

export async function logHours(formData: FormData) {
  const s = await writableScope();
  if (!s) return;

  const tail = String(formData.get("tail") ?? "").trim();
  const hours = Number(formData.get("hours") ?? 0);
  const cycles = Number(formData.get("cycles") ?? 0);
  const by = String(formData.get("by") ?? "line").trim().slice(0, 40) || "line";
  if (!tail || !Number.isFinite(hours) || hours <= 0 || hours > 1000) return;
  if (!Number.isFinite(cycles) || cycles < 0 || cycles > 10000) return;

  const aircraft = s.db.collection<Aircraft & Owned>("aircraft");
  const owned = await aircraft.findOne({ owner: s.owner, tail }, { projection: { _id: 1 } });
  if (!owned) return;

  const expiresAt = expiryFrom();
  await s.db.collection<HourLog & Owned>("hourLogs").insertOne({
    tail,
    at: new Date().toISOString(),
    hours,
    cycles: Math.round(cycles),
    by,
    owner: s.owner,
    expiresAt,
  });
  await aircraft.updateOne({ owner: s.owner, tail }, { $inc: { hours, cycles: Math.round(cycles) }, $set: { expiresAt } });
  revalidatePath(`/tail/${tail}`);
  revalidatePath("/");
}

export async function raiseDefect(formData: FormData) {
  const s = await writableScope();
  if (!s) return;

  const tail = String(formData.get("tail") ?? "").trim();
  const title = String(formData.get("title") ?? "").trim().slice(0, 160);
  const raw = String(formData.get("severity") ?? "C");
  const severity = (SEVERITIES as readonly string[]).includes(raw) ? (raw as Severity) : null;
  if (!tail || !title || !severity) return;

  const aircraft = s.db.collection<Aircraft & Owned>("aircraft");
  const owned = await aircraft.findOne({ owner: s.owner, tail }, { projection: { _id: 1 } });
  if (!owned) return;

  const defects = s.db.collection<Defect & Owned>("defects");
  const expiresAt = expiryFrom();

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
        owner: s.owner,
        expiresAt,
      });
      break;
    } catch (err) {
      const code = (err as { code?: number }).code;
      if (code !== 11000 || attempt === 4) return;
    }
  }

  if (severity === "A") {
    await aircraft.updateOne({ owner: s.owner, tail }, { $set: { status: "aog", expiresAt } });
  }
  revalidatePath(`/tail/${tail}`);
  revalidatePath("/defects");
  revalidatePath("/");
}
