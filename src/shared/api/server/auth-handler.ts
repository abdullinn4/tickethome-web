import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { backendUnavailable, backendUrl, forbiddenOrigin, isRequestFromSameSite } from "./backend";
import { SESSION_COOKIE, sessionCookieOptions } from "./session-cookie";

/**
 * Логин и регистрация: бэкенд отдаёт `accessToken` в теле, мы кладём его в httpOnly-cookie
 * и в браузер возвращаем только `{ ok: true }`. Ошибки бэкенда проходят как есть (статус и тело).
 */
export async function handleAuth(request: NextRequest, backendPath: string): Promise<Response> {
  if (!isRequestFromSameSite(request)) return forbiddenOrigin();

  let upstream: Response;
  try {
    upstream = await fetch(backendUrl(backendPath), {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json" },
      body: await request.text(),
      cache: "no-store",
    });
  } catch {
    return backendUnavailable();
  }

  if (!upstream.ok) {
    return new Response(await upstream.text(), {
      status: upstream.status,
      headers: { "content-type": upstream.headers.get("content-type") ?? "application/json" },
    });
  }

  const data: unknown = await upstream.json().catch(() => null);
  const token =
    typeof data === "object" && data !== null && "accessToken" in data ? data.accessToken : null;
  if (typeof token !== "string" || !token) return backendUnavailable();

  const response = NextResponse.json({ ok: true });
  response.cookies.set(SESSION_COOKIE, token, sessionCookieOptions);
  return response;
}
