import type {
  EventDetails,
  EventSeat,
  EventSummary,
  Location,
  OrderStatus,
  SeatCategory,
  SeatStatus,
  Ticket,
  User,
} from "../generated/api.generated";

/**
 * Контрольный набор из ТЗ 11.1 в границах контракта: цена задаётся категорией места, а не отдельным местом,
 * поэтому место «ряд 7, место 12 за 1 300 ₽» из ТЗ здесь стоит как все STANDARD (1 500 ₽).
 * Свободны в бюджете 2 000 ₽: ряд 6 места 12 и 13, ряд 7 место 12. Дороже бюджета (PREMIUM, 2 050 ₽): ряд 5 места 11–13.
 */

export const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

const MOSCOW_OFFSET_HOURS = 3;

/** Ближайшее время `hour:minute` по Москве (площадка в Казани, пояс совпадает), не раньше чем через час. */
function nextStart(hour: number, minute: number): Date {
  const now = new Date();
  const start = new Date(
    Date.UTC(
      now.getUTCFullYear(),
      now.getUTCMonth(),
      now.getUTCDate(),
      hour - MOSCOW_OFFSET_HOURS,
      minute,
    ),
  );
  if (start.getTime() < now.getTime() + 60 * 60 * 1000) start.setUTCDate(start.getUTCDate() + 1);
  return start;
}

export const ORGANIZER_ID = uuid(3);

export const USERS: User[] = [
  {
    id: uuid(1),
    email: "buyer@test.ru",
    role: "PURCHASER",
    blocked: false,
    createdAt: "2026-01-01T00:00:00Z",
  },
  {
    id: uuid(2),
    email: "other@test.ru",
    role: "PURCHASER",
    blocked: false,
    createdAt: "2026-01-01T00:00:00Z",
  },
  {
    id: ORGANIZER_ID,
    email: "org@test.ru",
    role: "ORGANIZER",
    blocked: false,
    createdAt: "2026-01-01T00:00:00Z",
  },
  {
    id: uuid(4),
    email: "admin@test.ru",
    role: "ADMIN",
    blocked: false,
    createdAt: "2026-01-01T00:00:00Z",
  },
  {
    id: uuid(5),
    email: "blocked@test.ru",
    role: "PURCHASER",
    blocked: true,
    createdAt: "2026-01-01T00:00:00Z",
  },
];

interface SeatPlan {
  id: string;
  eventId: string;
  row: number;
  number: number;
  category: SeatCategory;
  status: SeatStatus;
}

interface EventPlan {
  id: string;
  name: string;
  description: string;
  locationId: string;
  startsAt: Date;
  durationHours: number;
  ticketPrices: Record<SeatCategory, number>;
  rows: number[];
  numbers: number[];
  seatIdBase: number;
  premiumRows: number[];
  isFree: (row: number, number: number) => SeatStatus;
}

const LOCATIONS = [
  {
    id: uuid(100),
    name: "Малая сцена",
    address: "Казань, ул. Баумана, 51",
    description: "Камерный зал на 36 мест",
  },
  {
    id: uuid(101),
    name: "Клубная сцена",
    address: "Казань, ул. Пушкина, 12",
    description: "Клубный зал на 18 мест",
  },
];

const FREE_THEATRE = new Set(["6-12", "6-13", "7-12", "5-11", "5-12", "5-13"]);

const EVENT_PLANS: EventPlan[] = [
  {
    id: uuid(200),
    name: "Голоса города",
    description: "Театральная постановка о людях большого города.",
    locationId: LOCATIONS[0].id,
    startsAt: nextStart(19, 0),
    durationHours: 2,
    ticketPrices: { STANDARD: 1500, PREMIUM: 2050 },
    rows: [5, 6, 7, 8],
    numbers: [8, 9, 10, 11, 12, 13, 14, 15, 16],
    seatIdBase: 1000,
    premiumRows: [5],
    isFree: (row, number) =>
      FREE_THEATRE.has(`${row}-${number}`)
        ? "AVAILABLE"
        : row === 8 && number === 12
          ? "RESERVED"
          : "SOLD",
  },
  {
    id: uuid(201),
    name: "Синий час",
    description: "Концерт живой музыки в клубном формате.",
    locationId: LOCATIONS[1].id,
    startsAt: nextStart(20, 30),
    durationHours: 3,
    ticketPrices: { STANDARD: 1850, PREMIUM: 3000 },
    rows: [1, 2, 3],
    numbers: [1, 2, 3, 4, 5, 6],
    seatIdBase: 2000,
    premiumRows: [1],
    isFree: (row, number) => (row === 3 && number > 4 ? "SOLD" : "AVAILABLE"),
  },
];

const SEAT_PLANS: SeatPlan[] = EVENT_PLANS.flatMap((event) =>
  event.rows.flatMap((row, rowIndex) =>
    event.numbers.map((number, numberIndex) => ({
      id: uuid(event.seatIdBase + rowIndex * event.numbers.length + numberIndex),
      eventId: event.id,
      row,
      number,
      category: event.premiumRows.includes(row) ? ("PREMIUM" as const) : ("STANDARD" as const),
      status: event.isFree(row, number),
    })),
  ),
);

const SEAT_SIZE = 30;
const SEAT_STEP = 36;

export const LOCATION_DATA: Location[] = LOCATIONS.map((location) => {
  const event = EVENT_PLANS.find((e) => e.locationId === location.id)!;
  return {
    ...location,
    seats: SEAT_PLANS.filter((seat) => seat.eventId === event.id).map((seat) => {
      const x = event.numbers.indexOf(seat.number) * SEAT_STEP;
      const y = event.rows.indexOf(seat.row) * SEAT_STEP;
      return {
        id: seat.id,
        row: seat.row,
        number: seat.number,
        category: seat.category,
        coordinates: [
          { x, y },
          { x: x + SEAT_SIZE, y },
          { x: x + SEAT_SIZE, y: y + SEAT_SIZE },
          { x, y: y + SEAT_SIZE },
        ],
      };
    }),
  };
});

const locationBrief = (id: string) => {
  const { name, address } = LOCATIONS.find((l) => l.id === id)!;
  return { id, name, address };
};

const endsAt = (event: EventPlan) =>
  new Date(event.startsAt.getTime() + event.durationHours * 60 * 60 * 1000).toISOString();

export interface MockOrder {
  id: string;
  userId: string;
  seatIds: string[];
  totalPrice: number;
  status: OrderStatus;
  expiresAt: Date;
}

export interface MockDb {
  seatStatus: Map<string, SeatStatus>;
  orders: Map<string, MockOrder>;
  tickets: Array<{ userId: string; ticket: Ticket }>;
  users: User[];
  sessionUserId: string | null;
  nextId: number;
}

export function createDb(): MockDb {
  return {
    seatStatus: new Map(SEAT_PLANS.map((seat) => [seat.id, seat.status])),
    orders: new Map(),
    tickets: [],
    users: USERS.map((user) => ({ ...user })),
    sessionUserId: null,
    nextId: 10_000,
  };
}

export const findSeat = (seatId: string) => SEAT_PLANS.find((seat) => seat.id === seatId);
export const findEventPlan = (eventId: string) => EVENT_PLANS.find((event) => event.id === eventId);

export const seatPrice = (seat: SeatPlan) =>
  findEventPlan(seat.eventId)!.ticketPrices[seat.category];

export function eventSummaries(): EventSummary[] {
  return EVENT_PLANS.map((event) => ({
    id: event.id,
    name: event.name,
    description: event.description,
    location: locationBrief(event.locationId),
    startsAt: event.startsAt.toISOString(),
    endsAt: endsAt(event),
    ticketPrices: event.ticketPrices,
  }));
}

export function eventDetails(eventId: string, db: MockDb): EventDetails | undefined {
  const event = findEventPlan(eventId);
  if (!event) return undefined;
  const seats: EventSeat[] = SEAT_PLANS.filter((seat) => seat.eventId === eventId).map((seat) => ({
    id: seat.id,
    row: seat.row,
    number: seat.number,
    category: seat.category,
    status: db.seatStatus.get(seat.id) ?? seat.status,
  }));
  return {
    id: event.id,
    organizerId: ORGANIZER_ID,
    name: event.name,
    description: event.description,
    location: locationBrief(event.locationId),
    images: [],
    videos: [],
    startsAt: event.startsAt.toISOString(),
    endsAt: endsAt(event),
    ticketPrices: event.ticketPrices,
    seats,
    createdAt: "2026-01-01T00:00:00Z",
  };
}
