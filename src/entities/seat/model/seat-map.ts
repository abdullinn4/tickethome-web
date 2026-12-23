import type { EventSeat, Point, SeatCategory, SeatShape, TicketPrices } from "@/shared/api";
import { isWithinBudget } from "@/shared/lib/money";

/**
 * Состояния места на схеме зала. Состояние всегда показывается не только цветом (ТЗ, FR-02):
 * подписи для текста/иконки лежат в SEAT_STATE_LABELS.
 */
export type SeatState =
  "available-in-budget" | "available-over-budget" | "unavailable" | "selected" | "recommended";

export const SEAT_STATE_LABELS: Record<SeatState, string> = {
  "available-in-budget": "Свободно",
  "available-over-budget": "Дороже бюджета",
  unavailable: "Недоступно",
  selected: "Выбрано",
  recommended: "Рекомендуем",
};

export const SEAT_CATEGORY_LABELS: Record<SeatCategory, string> = {
  STANDARD: "Стандарт",
  PREMIUM: "Премиум",
};

export interface SeatView {
  id: string;
  row: number;
  number: number;
  /** В контракте нет секторов, пока вместо сектора используется категория места. */
  category: SeatCategory;
  /** Полная цена места в рублях (сбор уже включён). Нет цены для категории — undefined. */
  priceRubles: number | undefined;
  state: SeatState;
  /** Четыре угла по часовой стрелке от левого верхнего. */
  coordinates: Point[];
}

export interface ViewBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface SeatMapModel {
  /** Отсортированы по ряду, затем по номеру. */
  seats: SeatView[];
  rows: number[];
  /** Прямоугольник, в который помещается весь зал (для атрибута viewBox у SVG). */
  viewBox: ViewBox;
}

export interface BuildSeatMapInput {
  /** Статусы мест показа: `GET /api/events/{id}`. */
  eventSeats: EventSeat[];
  /** Геометрия мест зала: `GET /api/locations`. */
  locationSeats: SeatShape[];
  ticketPrices: TicketPrices;
  /** Бюджет в рублях. Не задан — «дороже бюджета» не бывает. */
  budgetRubles?: number;
  selectedSeatIds?: Iterable<string>;
  /** Рекомендация считается на сервере; клиент только подсвечивает присланное место. */
  recommendedSeatId?: string;
}

const rowNumberKey = (row: number, number: number) => `${row}:${number}`;

/**
 * Геометрию места ищем по общему UUID. Бэкенд обещал добавить `id` в ответ зала,
 * пока его может не быть — тогда сопоставляем по ряду и номеру.
 */
function indexGeometry(locationSeats: SeatShape[]) {
  const byId = new Map<string, SeatShape>();
  const byRowNumber = new Map<string, SeatShape>();
  for (const seat of locationSeats) {
    if (seat.id) byId.set(seat.id, seat);
    byRowNumber.set(rowNumberKey(seat.row, seat.number), seat);
  }
  return (seat: EventSeat) =>
    byId.get(seat.id) ?? byRowNumber.get(rowNumberKey(seat.row, seat.number));
}

function resolveState(
  seat: EventSeat,
  price: number | undefined,
  budgetRubles: number | undefined,
  selected: ReadonlySet<string>,
  recommendedSeatId: string | undefined,
): SeatState {
  // Занятое или без цены купить нельзя: выбор и рекомендация к нему не применяются
  // (место могли купить, пока пользователь выбирал — выбор тогда молча сбрасывается).
  if (seat.status !== "AVAILABLE" || price === undefined) return "unavailable";
  if (selected.has(seat.id)) return "selected";
  if (budgetRubles !== undefined && !isWithinBudget(price, budgetRubles))
    return "available-over-budget";
  if (seat.id === recommendedSeatId) return "recommended";
  return "available-in-budget";
}

function computeViewBox(seats: SeatView[]): ViewBox {
  const points = seats.flatMap((seat) => seat.coordinates);
  if (points.length === 0) return { x: 0, y: 0, width: 0, height: 0 };
  const xs = points.map((point) => point.x);
  const ys = points.map((point) => point.y);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  return { x, y, width: Math.max(...xs) - x, height: Math.max(...ys) - y };
}

/**
 * Собирает модель схемы зала: склеивает статусы показа с геометрией зала и определяет состояние
 * каждого места. Место без геометрии нарисовать нельзя, поэтому оно пропускается.
 */
export function buildSeatMap(input: BuildSeatMapInput): SeatMapModel {
  const { eventSeats, locationSeats, ticketPrices, budgetRubles, recommendedSeatId } = input;
  const selected = new Set(input.selectedSeatIds);
  const findGeometry = indexGeometry(locationSeats);

  const seats: SeatView[] = [];
  for (const eventSeat of eventSeats) {
    const geometry = findGeometry(eventSeat);
    if (!geometry) continue;
    const priceRubles = ticketPrices[eventSeat.category];
    seats.push({
      id: eventSeat.id,
      row: eventSeat.row,
      number: eventSeat.number,
      category: eventSeat.category,
      priceRubles,
      state: resolveState(eventSeat, priceRubles, budgetRubles, selected, recommendedSeatId),
      coordinates: geometry.coordinates,
    });
  }
  seats.sort((a, b) => a.row - b.row || a.number - b.number);

  return {
    seats,
    rows: [...new Set(seats.map((seat) => seat.row))],
    viewBox: computeViewBox(seats),
  };
}

/** Места, которые можно выбрать (свободные, в бюджете или дороже). */
export const isSelectable = (seat: SeatView) => seat.state !== "unavailable";

/**
 * Идентификаторы мест в центре каждого ряда (при чётном числе мест — двух средних).
 * Только подсказка для интерфейса, это не рекомендация: рекомендацию присылает сервер.
 */
export function rowCenterSeatIds(model: SeatMapModel): Set<string> {
  const byRow = new Map<number, SeatView[]>();
  for (const seat of model.seats) byRow.set(seat.row, [...(byRow.get(seat.row) ?? []), seat]);

  const centers = new Set<string>();
  for (const seats of byRow.values()) {
    const middle = (seats.length - 1) / 2;
    for (const index of new Set([Math.floor(middle), Math.ceil(middle)]))
      centers.add(seats[index].id);
  }
  return centers;
}
