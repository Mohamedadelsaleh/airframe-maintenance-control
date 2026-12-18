import { NextResponse, type NextRequest } from "next/server";

import {
  SESSION_COOKIE,
  SESSION_HEADER,
  mintSession,
  sessionCookieOptions,
  verifySession,
} from "@/lib/session-token";

export async function proxy(request: NextRequest) {
  const presented = request.cookies.get(SESSION_COOKIE)?.value;
  const verified = await verifySession(presented);
  const value = verified ? (presented as string) : (await mintSession()).value;

  const requestHeaders = new Headers(request.headers);
  // Always overwrite: a client-supplied header can never pick someone else's scope.
  requestHeaders.set(SESSION_HEADER, value);

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  if (!verified) response.cookies.set(SESSION_COOKIE, value, sessionCookieOptions());
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
