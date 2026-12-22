import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { backendUnavailable, backendUrl, forbiddenOrigin, isRequestFromSameSite } from "./backend";
import { SESSION_COOKIE } from "./session-cookie";

const FORWARDED_REQUEST_HEADERS = ["content-type", "accept"];

/**
 * Прокси на бэкенд: токен берётся из httpOnly-cookie и ставится в `Authorization`.
 * Заголовки `Authorization` и `Cookie` из браузера не пересылаются.
 */
export async function proxyToBackend(request: NextRequest): Promise<Response> {
  if (!isRequestFromSameSite(request)) return forbiddenOrigin();

  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const headers = new Headers();
  for (const name of FORWARDED_REQUEST_HEADERS) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }
  if (token) headers.set("authorization", `Bearer ${token}`);

  const hasBody = request.method !== "GET" && request.method !== "HEAD";
  let upstream: Response;
  try {
    upstream = await fetch(backendUrl(`${request.nextUrl.pathname}${request.nextUrl.search}`), {
      method: request.method,
      headers,
      body: hasBody ? await request.arrayBuffer() : undefined,
      redirect: "manual",
      cache: "no-store",
    });
  } catch {
    return backendUnavailable();
  }

  const response = new NextResponse(upstream.status === 204 ? null : upstream.body, {
    status: upstream.status,
    headers: { "content-type": upstream.headers.get("content-type") ?? "application/json" },
  });
  if (token && upstream.status === 401) response.cookies.delete(SESSION_COOKIE);
  return response;
}
