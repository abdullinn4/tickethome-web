import type { EventDetails } from "../generated/enhanced";
import { backendUrl } from "./backend";

/**
 * Для серверных компонентов и generateMetadata. Показ публичный, токен не нужен.
 * Бэкенд недоступен, API_BASE_URL не задан или показ не найден — возвращает null.
 * В разработке без бэкенда это почти всегда null: моки серверный код не видят (T0.9, вариант A).
 */
export async function getEvent(eventId: string): Promise<EventDetails | null> {
  try {
    const response = await fetch(backendUrl(`/api/events/${eventId}`), {
      headers: { accept: "application/json" },
      cache: "no-store",
    });
    return response.ok ? ((await response.json()) as EventDetails) : null;
  } catch {
    return null;
  }
}
