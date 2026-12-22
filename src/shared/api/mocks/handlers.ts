import { delay, http, HttpResponse } from "msw";
import type { HttpHandler, HttpResponseResolver } from "msw";

import type {
  Credentials,
  ErrorResponse,
  OrderCreated,
  PaymentResult,
  Role,
  Ticket,
  TokenResponse,
  User,
} from "../generated/api.generated";
import {
  createDb,
  eventDetails,
  eventSummaries,
  findEventPlan,
  findSeat,
  LOCATION_DATA,
  seatPrice,
  uuid,
} from "./data";
import type { MockDb } from "./data";
import { getScenario, SLOW_DELAY_MS } from "./scenario";

let db: MockDb = createDb();

/** Вернуть моки к начальному состоянию (заказы, билеты, сессия). */
export function resetMocks() {
  db = createDb();
}

const RESERVATION_MS = 15 * 60 * 1000;

const error = (message: string, status: number) =>
  HttpResponse.json({ message } satisfies ErrorResponse, { status });

const currentUser = () => db.users.find((user) => user.id === db.sessionUserId);

type Guard = { user: User; denied?: undefined } | { user?: undefined; denied: Response };

function requireUser(roles?: Role[]): Guard {
  const user = currentUser();
  if (!user) return { denied: error("Unauthorized", 401) };
  if (user.blocked || (roles && !roles.includes(user.role)))
    return { denied: error("Forbidden", 403) };
  return { user };
}

type Info = Parameters<HttpResponseResolver>[0];

/** Обёртка: задержка по сценарию `slow`. */
const route = (resolver: (info: Info) => Response | Promise<Response>) => async (info: Info) => {
  if (getScenario() === "slow") await delay(SLOW_DELAY_MS);
  return resolver(info);
};

function releaseSeats(seatIds: string[]) {
  for (const seatId of seatIds) db.seatStatus.set(seatId, "AVAILABLE");
}

function expireOrders() {
  for (const order of db.orders.values()) {
    if (order.status === "PENDING_PAYMENT" && order.expiresAt.getTime() <= Date.now()) {
      order.status = "CANCELED";
      releaseSeats(order.seatIds);
    }
  }
}

function login(email: string) {
  const user = db.users.find((u) => u.email === email);
  db.sessionUserId = user?.id ?? null;
  return HttpResponse.json({ accessToken: `mock-token-${user?.id}` } satisfies TokenResponse);
}

export const handlers: HttpHandler[] = [
  http.post(
    "*/api/auth/register",
    route(async ({ request }) => {
      const { email } = (await request.json()) as Credentials;
      if (db.users.some((user) => user.email === email))
        return error("This email is already taken", 409);
      db.users.push({
        id: uuid(db.nextId++),
        email,
        role: "PURCHASER",
        blocked: false,
        createdAt: new Date().toISOString(),
      });
      return login(email);
    }),
  ),

  http.post(
    "*/api/auth/login",
    route(async ({ request }) => {
      const { email, password } = (await request.json()) as Credentials;
      const user = db.users.find((u) => u.email === email);
      if (!user || password === "wrong") return error("Invalid email or password", 401);
      if (user.blocked) return error("Your account has been blocked", 403);
      return login(email);
    }),
  ),

  // Не входит в контракт бэкенда: это route handler самого Next (T1.5), в моках сбрасывает сессию.
  http.post(
    "*/api/auth/logout",
    route(() => {
      db.sessionUserId = null;
      return HttpResponse.json({ ok: true });
    }),
  ),

  http.get(
    "*/api/users/me",
    route(() => {
      const { user, denied } = requireUser();
      return denied ?? HttpResponse.json(user);
    }),
  ),

  http.post(
    "*/api/organizer",
    route(async ({ request }) => {
      const { user, denied } = requireUser(["ADMIN"]);
      if (!user) return denied;
      const { email } = (await request.json()) as Credentials;
      if (db.users.some((u) => u.email === email)) return error("This email is already taken", 409);
      const organizer: User = {
        id: uuid(db.nextId++),
        email,
        role: "ORGANIZER",
        blocked: false,
        createdAt: new Date().toISOString(),
      };
      db.users.push(organizer);
      return HttpResponse.json(organizer, { status: 201 });
    }),
  ),

  http.put(
    "*/api/user/:userId/block",
    route(async ({ request, params }) => {
      const { denied } = requireUser(["ADMIN"]);
      if (denied) return denied;
      const target = db.users.find((u) => u.id === String(params.userId));
      if (!target) return error("User not found", 404);
      target.blocked = ((await request.json()) as { blocked: boolean }).blocked;
      return HttpResponse.json(target);
    }),
  ),

  http.get(
    "*/api/event-templates",
    route(() => {
      const { denied } = requireUser(["ORGANIZER"]);
      return denied ?? HttpResponse.json({ content: [] });
    }),
  ),

  http.post(
    "*/api/event-templates",
    route(() => {
      const { denied } = requireUser(["ORGANIZER"]);
      return denied ?? HttpResponse.json({ id: uuid(db.nextId++) }, { status: 201 });
    }),
  ),

  http.get(
    "*/api/events",
    route(() => HttpResponse.json({ content: getScenario() === "empty" ? [] : eventSummaries() })),
  ),

  http.post(
    "*/api/events",
    route(() => {
      const { denied } = requireUser(["ORGANIZER"]);
      return denied ?? HttpResponse.json({ id: uuid(db.nextId++) }, { status: 201 });
    }),
  ),

  http.get(
    "*/api/events/:eventId",
    route(({ params }) => {
      expireOrders();
      const event = eventDetails(String(params.eventId), db);
      return event ? HttpResponse.json(event) : error("Event not found", 404);
    }),
  ),

  http.get(
    "*/api/locations",
    route(() => HttpResponse.json({ content: LOCATION_DATA })),
  ),

  http.post(
    "*/api/locations",
    route(() => {
      const { denied } = requireUser(["ADMIN"]);
      return denied ?? HttpResponse.json({ id: uuid(db.nextId++) }, { status: 201 });
    }),
  ),

  http.post(
    "*/api/orders",
    route(async ({ request }) => {
      const { user, denied } = requireUser(["PURCHASER"]);
      if (!user) return denied;
      expireOrders();
      const { seatIds } = (await request.json()) as { seatIds: string[] };
      if (!seatIds?.length) return error("seatIds must not be empty", 400);

      const seats = seatIds.map(findSeat);
      if (seats.some((seat) => !seat)) return error("Seat not found", 404);
      if (
        getScenario() === "seat-conflict" ||
        seatIds.some((id) => db.seatStatus.get(id) !== "AVAILABLE")
      ) {
        return error("Seat is not available", 409);
      }

      const order = {
        id: uuid(db.nextId++),
        userId: user.id,
        seatIds,
        totalPrice: seats.reduce((sum, seat) => sum + seatPrice(seat!), 0),
        status: "PENDING_PAYMENT" as const,
        expiresAt: new Date(Date.now() + RESERVATION_MS),
      };
      db.orders.set(order.id, order);
      for (const seatId of seatIds) db.seatStatus.set(seatId, "RESERVED");

      return HttpResponse.json(
        {
          id: order.id,
          payLink: `/checkout/${order.id}`,
          totalPrice: order.totalPrice,
          expiresAt: order.expiresAt.toISOString(),
        } satisfies OrderCreated,
        { status: 201 },
      );
    }),
  ),

  http.post(
    "*/api/orders/:orderId/pay",
    route(async ({ request, params }) => {
      const { user, denied } = requireUser(["PURCHASER"]);
      if (!user) return denied;
      const order = db.orders.get(String(params.orderId));
      if (!order) return error("Order not found", 404);
      if (order.userId !== user.id) return error("Forbidden", 403);
      expireOrders();
      if (order.status === "CANCELED") return error("Order has expired", 409);
      if (order.status === "PAID") return error("Order is already paid", 409);

      const { paymentMethodId } = (await request.json()) as { paymentMethodId: string };
      if (getScenario() === "payment-declined" || paymentMethodId !== "pm_mock_success") {
        order.status = "CANCELED";
        releaseSeats(order.seatIds);
        return error("Payment declined", 402);
      }

      order.status = "PAID";
      const paidAt = new Date().toISOString();
      for (const seatId of order.seatIds) {
        db.seatStatus.set(seatId, "SOLD");
        const seat = findSeat(seatId)!;
        const event = findEventPlan(seat.eventId)!;
        const details = eventDetails(event.id, db)!;
        db.tickets.push({
          userId: user.id,
          ticket: {
            id: uuid(db.nextId++),
            orderId: order.id,
            event: {
              id: event.id,
              name: event.name,
              startsAt: details.startsAt,
              endsAt: details.endsAt,
              location: { name: details.location.name, address: details.location.address },
            },
            seat: { row: seat.row, number: seat.number, category: seat.category },
            price: seatPrice(seat),
            code: uuid(db.nextId++),
            createdAt: paidAt,
          },
        });
      }
      return HttpResponse.json({
        id: order.id,
        status: order.status,
        paidAt,
        storeLink: "/tickets",
      } satisfies PaymentResult);
    }),
  ),

  http.get(
    "*/api/tickets",
    route(() => {
      const { user, denied } = requireUser();
      if (!user) return denied;
      const content: Ticket[] = db.tickets.filter((t) => t.userId === user.id).map((t) => t.ticket);
      return HttpResponse.json({ content });
    }),
  ),
];
