import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { randomBytes, scrypt as scryptCb, timingSafeEqual } from "crypto";
import { promisify } from "util";

import { ensureIndexes, getDb, type SessionDoc } from "./db";
import { SESSION_TTL_MS } from "./session-token";
import { ROLES, ROLE_LABEL, USER_COOKIE, signUserCookie, verifyUserCookie, type CurrentUser, type Role } from "./user-token";
import { getSessionId } from "./session";

const scrypt = promisify(scryptCb) as (
  password: string,
  salt: string,
  keylen: number,
  options: { N: number; r: number; p: number }
) => Promise<Buffer>;


const SCRYPT = { N: 16384, r: 8, p: 1 } as const;
const SCRYPT_LABEL = `scrypt:N=${SCRYPT.N},r=${SCRYPT.r},p=${SCRYPT.p}`;


export type UserDoc = { email: string; name: string; role: Role; salt: string; hash: string; params: string };
export type { CurrentUser, Role };
export { ROLES, ROLE_LABEL, USER_COOKIE, signUserCookie, verifyUserCookie };

/** The demo accounts. One password for all three, shown on the sign-in page. */
export const SEED_USERS: Array<{ email: string; name: string; role: Role }> = [
  { email: "planner@airframe.demo", name: "Nadia Farouk", role: "planner" },
  { email: "engineer@airframe.demo", name: "Tomas Reiner", role: "engineer" },
  { email: "certifying@airframe.demo", name: "Aisha Kamel", role: "certifying" },
];

export const DEMO_PASSWORD = process.env.DEMO_PASSWORD ?? "airframe-demo";

export async function hashPassword(password: string): Promise<{ salt: string; hash: string; params: string }> {
  const salt = randomBytes(16).toString("hex");
  const key = await scrypt(password, salt, 64, SCRYPT);
  return { salt, hash: key.toString("hex"), params: SCRYPT_LABEL };
}

export async function verifyPassword(password: string, user: UserDoc): Promise<boolean> {
  const key = await scrypt(password, user.salt, 64, SCRYPT);
  const stored = Buffer.from(user.hash, "hex");
  if (stored.length !== key.length) return false;
  return timingSafeEqual(stored, key);
}

/** Seeds the three demo users once. Passwords are hashed here and never stored in the clear. */
export async function ensureUsers(): Promise<void> {
  const db = await getDb();
  if (!db) return;
  const users = db.collection<UserDoc>("users");
  if ((await users.countDocuments()) > 0) return;
  const { salt, hash, params } = await hashPassword(DEMO_PASSWORD);
  await users
    .insertMany(
      SEED_USERS.map((u) => ({ ...u, salt, hash, params })),
      { ordered: false }
    )
    .catch(() => undefined);
}

export async function findUserByEmail(email: string): Promise<UserDoc | null> {
  const db = await getDb();
  if (!db) return null;
  await ensureUsers();
  return db.collection<UserDoc>("users").findOne({ email: email.toLowerCase().trim() });
}

/** The signed-in user, checked against the server-side session so sign-out really revokes it. */
export async function currentUser(): Promise<CurrentUser | null> {
  const jar = await cookies();
  const claim = await verifyUserCookie(jar.get(USER_COOKIE)?.value);
  if (!claim) return null;
  const db = await getDb();
  if (!db) return { email: claim.email, name: claim.name, role: claim.role };
  const sid = await getSessionId();
  if (!sid) return null;
  const session = await db.collection<SessionDoc>("sessions").findOne({ _id: sid });
  if (!session || session.userId !== claim.email) return null;
  return { email: claim.email, name: claim.name, role: claim.role };
}

/** Server-side guard for every action: identity first, then the roles the action was built for. */
export async function requireUser(roles?: readonly Role[]): Promise<CurrentUser> {
  const user = await currentUser();
  if (!user) redirect("/sign-in");
  if (roles && !roles.includes(user.role)) {
    throw new Error(`Refused: this action requires ${roles.map((r) => ROLE_LABEL[r]).join(" or ")}.`);
  }
  return user;
}

export async function attachUserToSession(email: string | null): Promise<void> {
  const db = await getDb();
  if (!db) return;
  await ensureIndexes(db);
  const sid = await getSessionId();
  if (!sid) return;
  const now = new Date();
  await db
    .collection<SessionDoc>("sessions")
    .updateOne(
      { _id: sid },
      { $set: { userId: email, expiresAt: new Date(now.getTime() + SESSION_TTL_MS) }, $setOnInsert: { createdAt: now } },
      { upsert: true }
    );
}
