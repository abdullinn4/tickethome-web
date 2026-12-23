import { todayIsoDate } from "@/shared/lib/date";

import { budgetRublesSchema, createSearchEventsSchema } from "./schema";
import type { SearchFilters } from "./schema";

export const DEFAULT_CITY = "Казань";
export const DEFAULT_BUDGET_RUBLES = 2000;

/** Значения по умолчанию: пустой URL означает «Казань, сегодня, любая категория, 2 000 ₽». */
export function defaultFilters(now: Date = new Date()): SearchFilters {
  return {
    city: DEFAULT_CITY,
    date: todayIsoDate(now),
    category: "any",
    budgetRubles: DEFAULT_BUDGET_RUBLES,
  };
}

/** Фильтры → строка параметров для адресной строки. */
export function filtersToSearch(filters: SearchFilters): string {
  const params = new URLSearchParams();
  params.set("city", filters.city);
  params.set("date", filters.date);
  if (filters.category !== "any") params.set("category", filters.category);
  params.set("budget", String(filters.budgetRubles));
  return params.toString();
}

/**
 * Строка параметров → фильтры. URL нельзя доверять (пользователь может написать туда
 * что угодно), поэтому результат прогоняется через ту же zod-схему, что и форма.
 * Если параметры сломаны — возвращаем значения по умолчанию, а не падаем.
 */
export function searchToFilters(search: string, now: Date = new Date()): SearchFilters {
  const params = new URLSearchParams(search);
  const base = defaultFilters(now);
  const candidate = {
    city: params.get("city") ?? base.city,
    date: params.get("date") ?? base.date,
    category: params.get("category") ?? base.category,
    budgetRubles: params.has("budget") ? Number(params.get("budget")) : base.budgetRubles,
  };
  const parsed = createSearchEventsSchema(now).safeParse(candidate);
  return parsed.success ? parsed.data : base;
}

type SearchParamsRecord = Record<string, string | string[] | undefined>;

/** Параметры страницы Next (`searchParams`) → фильтры. Повторяющиеся параметры: берём первый. */
export function searchParamsToFilters(
  record: SearchParamsRecord,
  now: Date = new Date(),
): SearchFilters {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(record)) {
    const first = Array.isArray(value) ? value[0] : value;
    if (first !== undefined) params.set(key, first);
  }
  return searchToFilters(params.toString(), now);
}

/** Бюджет из параметра `?budget=` (на странице показа). Нет параметра или он сломан — undefined. */
export function parseBudgetParam(value: string | string[] | undefined): number | undefined {
  const first = Array.isArray(value) ? value[0] : value;
  if (first === undefined || first.trim() === "") return undefined;
  const parsed = budgetRublesSchema.safeParse(Number(first));
  return parsed.success ? parsed.data : undefined;
}
