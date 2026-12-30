import type { AuditEntry, Owned } from "./db";

type Db = NonNullable<Awaited<ReturnType<typeof import("./db").getDb>>>;

/**
 * The one writer for the audit trail. Append only: there is no update and no delete, and no caller
 * may write an entry that is not tied to a tail.
 */
export async function appendAudit(db: Db, owner: string, entry: AuditEntry, expiresAt: Date): Promise<void> {
  await db
    .collection<AuditEntry & Owned>("audit")
    .insertOne({ ...entry, owner, expiresAt })
    .catch(() => undefined);
}

/** Newest first: a tail's history reads as one timeline. */
export async function auditFor(db: Db, owner: string, tail: string, limit = 40): Promise<AuditEntry[]> {
  return db
    .collection<AuditEntry & Owned>("audit")
    .find({ owner, tail })
    .sort({ at: -1 })
    .limit(limit)
    .toArray();
}
