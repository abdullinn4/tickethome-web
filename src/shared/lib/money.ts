/**
 * Деньги в проекте — целые рубли: так их отдаёт бэкенд, копеек и отдельного сбора нет
 * (сбор уже включён в цену, см. `docs/api/backend-questions.md`).
 * Форматирование — только здесь.
 */

const rublesFormatter = new Intl.NumberFormat("ru-RU", {
  style: "currency",
  currency: "RUB",
  maximumFractionDigits: 0,
});

/** Рубли → строка для интерфейса: 1500 → "1 500 ₽". */
export function formatMoney(rubles: number): string {
  return rublesFormatter.format(rubles);
}

/** Полная цена билета в рублях: номинал + обязательный сбор (если сбор приходит отдельно). */
export function totalPriceRubles(nominalRubles: number, feeRubles: number): number {
  return nominalRubles + feeRubles;
}

/**
 * Подходит ли полная цена под бюджет (оба аргумента в рублях).
 * Граница включительно: цена 2000 при бюджете 2000 подходит (ТЗ, FR-01).
 */
export function isWithinBudget(fullPriceRubles: number, budgetRubles: number): boolean {
  return fullPriceRubles <= budgetRubles;
}
