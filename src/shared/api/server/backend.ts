import type { NextRequest } from "next/server";

export function backendUrl(pathWithSearch: string): string {
  const base = process.env.API_BASE_URL;
  if (!base) throw new Error("API_BASE_URL is not set");
  return `${base.replace(/\/$/, "")}${pathWithSearch}`;
}

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

/** CSRF: запрос, меняющий данные, должен прийти с нашего же сайта (cookie живёт с `SameSite=Lax`, это второй слой). */
export function isRequestFromSameSite(request: NextRequest): boolean {
  if (SAFE_METHODS.has(request.method)) return true;
  if (request.headers.get("sec-fetch-site") === "cross-site") return false;
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try {
    return new URL(origin).host === request.nextUrl.host;
  } catch {
    return false;
  }
}

export const forbiddenOrigin = () =>
  Response.json({ message: "Cross-site request rejected" }, { status: 403 });

export const backendUnavailable = () =>
  Response.json({ message: "Backend is unavailable" }, { status: 502 });
