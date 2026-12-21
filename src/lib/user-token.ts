// Signed identity claim. Pure Web Crypto and no database, so the proxy can verify it cheaply.
import { signSession } from "./session-token";

export const USER_COOKIE = "af_user";
export const USER_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export const ROLES = ["planner", "engineer", "certifying"] as const;
export type Role = (typeof ROLES)[number];

export const ROLE_LABEL: Record<Role, string> = {
  planner: "Planner",
  engineer: "Engineer",
  certifying: "Certifying staff",
};

export type CurrentUser = { email: string; name: string; role: Role };

export function userCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: Math.floor(USER_TTL_MS / 1000),
  };
}

export async function signUserCookie(user: CurrentUser): Promise<string> {
  const payload = `${user.email}|${user.role}|${user.name}|${Date.now()}`;
  return `${payload}|${await signSession(payload)}`;
}

export async function verifyUserCookie(raw: string | null | undefined): Promise<(CurrentUser & { issuedAt: number }) | null> {
  if (!raw) return null;
  const cut = raw.lastIndexOf("|");
  if (cut <= 0) return null;
  const payload = raw.slice(0, cut);
  const sig = raw.slice(cut + 1);
  if ((await signSession(payload)) !== sig) return null;
  const [email, role, name, issued] = payload.split("|");
  if (!email || !role || !name || !issued) return null;
  if (!(ROLES as readonly string[]).includes(role)) return null;
  const issuedAt = Number(issued);
  if (!Number.isFinite(issuedAt) || Date.now() - issuedAt > USER_TTL_MS) return null;
  return { email, role: role as Role, name, issuedAt };
}
