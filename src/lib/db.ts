import { MongoClient, type Db } from "mongodb";

const uri = process.env.MONGODB_URI;
const dbName = process.env.MONGODB_DB ?? "airframe";

declare global {
  // eslint-disable-next-line no-var
  var _airframeClient: MongoClient | undefined;
}

export async function getDb(): Promise<Db | null> {
  if (!uri) return null;
  if (!global._airframeClient) {
    global._airframeClient = new MongoClient(uri, { serverSelectionTimeoutMS: 4000 });
  }
  return global._airframeClient.db(dbName);
}

export type Aircraft = {
  tail: string;
  type: string;
  hours: number;
  cycles: number;
  aCheckDueHours: number;
  aCheckDueDate: string;
  status: "serviceable" | "check" | "aog";
};

export type Defect = {
  tail: string;
  ref: string;
  title: string;
  severity: "A" | "B" | "C" | "D";
  raisedAt: string;
  status: "open" | "deferred" | "closed";
  melDue?: string;
  raisedBy?: string;
  raisedByRole?: string;
};

export type HourLog = { tail: string; at: string; hours: number; cycles: number; by: string; byRole?: string };

/** Every document written by a visitor carries the scope it belongs to and its expiry. */
export type Owned = { owner: string; expiresAt: Date };

export type SessionDoc = { _id: string; createdAt: Date; expiresAt: Date; seededAt?: Date; seedDay?: string; userId?: string | null };

let indexes: Promise<void> | null = null;

/**
 * Unique per-owner keys make a duplicated clone impossible under concurrent first visits.
 * The TTL indexes are the cleanup: expired sessions delete themselves.
 */
export async function ensureIndexes(db: Db): Promise<void> {
  if (!indexes) {
    indexes = (async () => {
      await db.collection("aircraft").createIndexes([
        { key: { owner: 1, tail: 1 }, unique: true, name: "owner_tail" },
        { key: { expiresAt: 1 }, expireAfterSeconds: 0, name: "ttl" },
      ]);
      await db.collection("defects").createIndexes([
        { key: { owner: 1, ref: 1 }, unique: true, name: "owner_ref" },
        { key: { expiresAt: 1 }, expireAfterSeconds: 0, name: "ttl" },
      ]);
      await db.collection("hourLogs").createIndexes([
        { key: { owner: 1, at: -1 }, name: "owner_at" },
        { key: { expiresAt: 1 }, expireAfterSeconds: 0, name: "ttl" },
      ]);
      await db.collection("sessions").createIndexes([
        { key: { expiresAt: 1 }, expireAfterSeconds: 0, name: "ttl" },
        { key: { userId: 1 }, name: "user" },
      ]);
      await db.collection("users").createIndexes([{ key: { email: 1 }, unique: true, name: "email" }]);

      // One-time sweep: the pre-session shared records belong to nobody and are read by no code path.
      for (const name of ["aircraft", "defects", "hourLogs"]) {
        await db.collection(name).deleteMany({ owner: { $exists: false } });
      }
    })().catch((err) => {
      indexes = null;
      throw err;
    });
  }
  return indexes;
}
