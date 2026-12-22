import { cookies } from "next/headers";

import { backendUrl } from "./backend";
import { SESSION_COOKIE } from "./session-cookie";

export interface CurrentUser {
  id: string;
  email: string;
  role: "PURCHASER" | "ORGANIZER" | "ADMIN";
  blocked: boolean;
}

/** Для серверных компонентов. Без токена или при любой ошибке бэкенда возвращает `null`. */
export async function getCurrentUser(): Promise<CurrentUser | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  try {
    const response = await fetch(backendUrl("/api/users/me"), {
      headers: { authorization: `Bearer ${token}`, accept: "application/json" },
      cache: "no-store",
    });
    return response.ok ? ((await response.json()) as CurrentUser) : null;
  } catch {
    return null;
  }
}
