// Signed session token: a random id plus an HMAC over it.
// Pure Web Crypto so the same code runs in middleware (edge) and in server actions (node).

export const SESSION_COOKIE = "af_session";
export const SESSION_HEADER = "x-af-session";
export const SESSION_TTL_DAYS = 7;
export const SESSION_TTL_MS = SESSION_TTL_DAYS * 24 * 60 * 60 * 1000;
export const SESSION_REFRESH_MS = 24 * 60 * 60 * 1000;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

function secretMaterial(): string {
  const explicit = process.env.SESSION_SECRET;
  if (explicit && explicit.length >= 16) return explicit;
  // Fall back to the database URI, which is already a server-only secret in every environment.
  return `airframe-session:${process.env.MONGODB_URI ?? "local-dev-only"}`;
}

let keyPromise: Promise<CryptoKey> | null = null;

function key(): Promise<CryptoKey> {
  if (!keyPromise) {
    const material = new TextEncoder().encode(secretMaterial());
    keyPromise = crypto.subtle.importKey("raw", material, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  }
  return keyPromise;
}

function b64url(bytes: Uint8Array): string {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function same(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function signSession(id: string): Promise<string> {
  const mac = await crypto.subtle.sign("HMAC", await key(), new TextEncoder().encode(id));
  return b64url(new Uint8Array(mac));
}

export function newSessionId(): string {
  return crypto.randomUUID();
}

/** Returns the session id only when the signature matches. Never trusts a raw client value. */
export async function verifySession(raw: string | null | undefined): Promise<string | null> {
  if (!raw) return null;
  const dot = raw.indexOf(".");
  if (dot <= 0 || dot === raw.length - 1) return null;
  const id = raw.slice(0, dot);
  const sig = raw.slice(dot + 1);
  if (!UUID.test(id)) return null;
  const expected = await signSession(id);
  return same(sig, expected) ? id : null;
}

export async function mintSession(): Promise<{ id: string; value: string }> {
  const id = newSessionId();
  return { id, value: `${id}.${await signSession(id)}` };
}

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_DAYS * 24 * 60 * 60,
  };
}
