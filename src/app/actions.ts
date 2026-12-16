"use server";
import { revalidatePath } from "next/cache";
import { getDb, type Aircraft, type Defect, type HourLog } from "@/lib/db";

export async function logHours(formData: FormData) {
  const db = await getDb();
  const tail = String(formData.get("tail") ?? "");
  const hours = Number(formData.get("hours") ?? 0);
  const cycles = Number(formData.get("cycles") ?? 0);
  const by = String(formData.get("by") ?? "line");
  if (!db || !tail || !Number.isFinite(hours) || hours <= 0) return;
  await db.collection<HourLog>("hourLogs").insertOne({ tail, at: new Date().toISOString(), hours, cycles, by });
  await db.collection<Aircraft>("aircraft").updateOne({ tail }, { $inc: { hours, cycles } });
  revalidatePath(`/tail/${tail}`);
  revalidatePath("/");
}

export async function raiseDefect(formData: FormData) {
  const db = await getDb();
  const tail = String(formData.get("tail") ?? "");
  const title = String(formData.get("title") ?? "").trim();
  const severity = String(formData.get("severity") ?? "C") as Defect["severity"];
  if (!db || !tail || !title) return;
  const count = await db.collection<Defect>("defects").countDocuments();
  const ref = `DEF-${String(420 + count).padStart(4, "0")}`;
  await db.collection<Defect>("defects").insertOne({
    tail, ref, title, severity, raisedAt: new Date().toISOString().slice(0, 10), status: "open",
  });
  if (severity === "A") await db.collection<Aircraft>("aircraft").updateOne({ tail }, { $set: { status: "aog" } });
  revalidatePath(`/tail/${tail}`);
  revalidatePath("/defects");
}
