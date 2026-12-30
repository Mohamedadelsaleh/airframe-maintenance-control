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
  closedAt?: string;
  closedBy?: string;
  closedByLicence?: string;
  deferredAt?: string;
};

export type HourLog = { tail: string; at: string; hours: number; cycles: number; by: string; byRole?: string };

/** A work order is the job a defect becomes. Its state moves one step at a time, gated by role. */
export type WorkOrderState = "open" | "in_work" | "awaiting_inspection" | "released";

export type WorkOrderEvent = { at: string; by: string; role: string; kind: string; from?: string; to?: string };

export type WorkOrder = {
  ref: string;
  seq: number;
  tail: string;
  defectRef?: string | null;
  title: string;
  state: WorkOrderState;
  assignedTo?: string | null;
  assignedToName?: string | null;
  raisedBy?: string;
  raisedByRole?: string;
  createdAt: string;
  updatedAt: string;
  events: WorkOrderEvent[];
  /** The release record: who signed it, under which licence, and what happened to the defect. */
  release?: {
    at: string;
    by: string;
    email: string;
    role: string;
    licence: string;
    attestation: string;
    outcome: "rectified" | "deferred";
    melDue?: string | null;
  } | null;
};

/**
 * The audit trail is append-only. There is one writer (appendAudit) and no update or delete path
 * anywhere in the app; the entries are the record, not a cache of it.
 */
export type AuditKind =
  | "wo.raised"
  | "wo.assigned"
  | "wo.state"
  | "wo.released"
  | "defect.raised"
  | "defect.closed"
  | "defect.deferred"
  | "tail.returned_to_service";

export type AuditEntry = {
  at: string;
  kind: AuditKind;
  tail: string;
  woRef?: string | null;
  defectRef?: string | null;
  actor: string;
  actorEmail: string;
  role: string;
  licence?: string | null;
  summary: string;
};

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
      await db.collection("workOrders").createIndexes([
        { key: { owner: 1, ref: 1 }, unique: true, name: "owner_ref" },
        { key: { owner: 1, tail: 1, createdAt: 1 }, name: "owner_tail_created" },
        { key: { owner: 1, state: 1, createdAt: 1 }, name: "owner_state_created" },
        { key: { expiresAt: 1 }, expireAfterSeconds: 0, name: "ttl" },
      ]);
      await db.collection("audit").createIndexes([
        { key: { owner: 1, tail: 1, at: -1 }, name: "owner_tail_at" },
        { key: { owner: 1, at: -1 }, name: "owner_at" },
        { key: { expiresAt: 1 }, expireAfterSeconds: 0, name: "ttl" },
      ]);
      // A unique index on counters.key shipped for an hour and then left the collection unusable:
      // every counter document has no key, so the second one collides on null. Drop it if it exists.
      await db.collection("counters").dropIndex("key").catch(() => undefined);
      await db.collection("sessions").createIndexes([
        { key: { expiresAt: 1 }, expireAfterSeconds: 0, name: "ttl" },
        { key: { userId: 1 }, name: "user" },
      ]);
      await db.collection("users").createIndexes([{ key: { email: 1 }, unique: true, name: "email" }]);

      // One-time sweep: the pre-session shared records belong to nobody and are read by no code path.
      for (const name of ["aircraft", "defects", "hourLogs", "workOrders", "audit"]) {
        await db.collection(name).deleteMany({ owner: { $exists: false } });
      }
    })().catch((err) => {
      indexes = null;
      throw err;
    });
  }
  return indexes;
}
