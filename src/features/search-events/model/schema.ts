import { z } from "zod";

import { todayIsoDate } from "@/shared/lib/date";

// Временные локальные константы: в контракте API ни города, ни категории пока нет
// (бэкенд добавит позже). Список категорий — по ТЗ, раздел 1.2.
export const CITY_OPTIONS = ["Казань"] as const;

export const CATEGORY_VALUES = ["any", "theater", "comedy", "music", "lecture"] as const;

export const CATEGORY_LABELS: Record<(typeof CATEGORY_VALUES)[number], string> = {
  any: "Любая",
  theater: "Театр",
  comedy: "Стендап и комедия",
  music: "Концерт",
  lecture: "Лекции и мастер-классы",
};

export const budgetRublesSchema = z
  .number({ invalid_type_error: "Введите сумму" })
  .int("Сумма должна быть целым числом рублей")
  .min(1, "Бюджет должен быть больше нуля")
  .max(1_000_000, "Слишком большая сумма");

/**
 * `now` нужен только тестам и разбору URL с заданным «сейчас». Без него «сегодня» определяется
 * в момент проверки, поэтому долго живущая страница не залипает на вчерашней дате.
 */
export const createSearchEventsSchema = (now?: Date) =>
  z.object({
    city: z.string().min(1, "Укажите город"),
    date: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Укажите дату")
      .refine((value) => value >= todayIsoDate(now), "Дата не может быть в прошлом"),
    category: z.enum(CATEGORY_VALUES),
    budgetRubles: budgetRublesSchema,
  });

export const searchEventsSchema = createSearchEventsSchema();

export type SearchFilters = z.infer<typeof searchEventsSchema>;
