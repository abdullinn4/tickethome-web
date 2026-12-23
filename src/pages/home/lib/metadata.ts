import type { Metadata } from "next";

import { DEFAULT_BUDGET_RUBLES, DEFAULT_CITY, parseBudgetParam } from "@/features/search-events";
import { formatMoney } from "@/shared/lib/money";

import type { HomePageProps } from "../ui/HomePage";

/**
 * Заголовок и описание страницы подбора из условий в URL.
 * Метаданные генерируются при пререндере, поэтому `new Date()` здесь запрещён (cacheComponents):
 * дата из фильтров метаданным не нужна, разбираем только город и бюджет, без zod-схемы с датами.
 */
export async function buildHomeMetadata({ searchParams }: HomePageProps): Promise<Metadata> {
  const raw = await searchParams;
  const cityParam = Array.isArray(raw.city) ? raw.city[0] : raw.city;
  const city = cityParam?.trim() ? cityParam : DEFAULT_CITY;
  const budgetRubles = parseBudgetParam(raw.budget) ?? DEFAULT_BUDGET_RUBLES;
  return {
    title: `Подбор показов: ${city}, до ${formatMoney(budgetRubles)}`,
    description: `Показы в городе ${city} с билетами до ${formatMoney(budgetRubles)}`,
  };
}
