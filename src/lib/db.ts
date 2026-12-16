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
};

export type HourLog = { tail: string; at: string; hours: number; cycles: number; by: string };
