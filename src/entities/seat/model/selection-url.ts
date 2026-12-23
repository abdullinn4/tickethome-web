const MAX_SEATS = 20;
const SEAT_ID = /^[\w-]{1,64}$/;

/**
 * Выбранные места лежат в URL (`?seats=id1,id2`): так выбор переживает вход и перезагрузку.
 * URL — недоверенный ввод, поэтому берём только похожие на id значения, без повторов и не больше лимита.
 */
export function parseSeatsParam(value: string | string[] | undefined): string[] {
  const raw = Array.isArray(value) ? value[0] : value;
  if (!raw) return [];
  const ids = raw.split(",").filter((id) => SEAT_ID.test(id));
  return [...new Set(ids)].slice(0, MAX_SEATS);
}

interface SeatReturnInput {
  eventId: string;
  budgetRubles?: number;
  seatIds: string[];
}

/** Путь страницы показа с выбранными местами и бюджетом: сюда возвращаем гостя после входа (AC-05). */
export function buildSeatReturnTo({ eventId, budgetRubles, seatIds }: SeatReturnInput): string {
  const params = new URLSearchParams();
  if (budgetRubles !== undefined) params.set("budget", String(budgetRubles));
  if (seatIds.length > 0) params.set("seats", seatIds.join(","));
  const query = params.toString();
  return `/events/${eventId}${query ? `?${query}` : ""}#seats`;
}
