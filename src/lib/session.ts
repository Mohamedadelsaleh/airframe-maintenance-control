import { cookies, headers } from "next/headers";

import { SESSION_COOKIE, SESSION_HEADER, verifySession } from "./session-token";

export { SESSION_COOKIE, SESSION_TTL_MS, SESSION_TTL_DAYS, SESSION_REFRESH_MS } from "./session-token";

/**
 * The session id for this request, derived only from the signed httpOnly cookie.
 * Middleware stamps the same signed value onto a request header so the very first
 * render (before the browser has the cookie) already has a scope.
 */
export async function getSessionId(): Promise<string | null> {
  const jar = await cookies();
  const fromCookie = await verifySession(jar.get(SESSION_COOKIE)?.value);
  if (fromCookie) return fromCookie;
  const h = await headers();
  return verifySession(h.get(SESSION_HEADER));
}
