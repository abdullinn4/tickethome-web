import type { TicketPrices } from "@/shared/api";

/** Минимальная цена билета на показ в рублях. Пустая карта цен → undefined (цену не показываем). */
export function minTicketPrice(ticketPrices: TicketPrices): number | undefined {
  const prices = Object.values(ticketPrices);
  return prices.length ? Math.min(...prices) : undefined;
}
