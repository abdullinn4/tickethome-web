import type { Metadata } from "next";

import { searchParamsToFilters } from "@/features/search-events";
import { formatMoney } from "@/shared/lib/money";

import type { HomePageProps } from "../ui/HomePage";

/** Заголовок и описание страницы подбора зависят от условий в URL. */
export async function buildHomeMetadata({ searchParams }: HomePageProps): Promise<Metadata> {
  const { city, budgetRubles } = searchParamsToFilters(await searchParams);
  return {
    title: `Подбор показов: ${city}, до ${formatMoney(budgetRubles)}`,
    description: `Показы в городе ${city} с билетами до ${formatMoney(budgetRubles)}`,
  };
}
