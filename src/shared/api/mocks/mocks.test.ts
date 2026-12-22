import { configureStore } from "@reduxjs/toolkit";
import { describe, expect, it } from "vitest";

import { baseApi, enhancedApi } from "@/shared/api";
import type { EventDetails } from "@/shared/api";

import { setScenario } from "./scenario";

const api = enhancedApi.endpoints;

function setup() {
  const store = configureStore({
    reducer: { [baseApi.reducerPath]: baseApi.reducer },
    middleware: (getDefault) => getDefault().concat(baseApi.middleware),
  });
  const call = <T>(action: unknown) => store.dispatch(action as never) as unknown as Promise<T>;
  return { store, call };
}

type Result<T> = { data?: T; error?: { kind: string; status?: number } };

const login = (call: ReturnType<typeof setup>["call"], email = "buyer@test.ru", password = "ok") =>
  call<Result<unknown>>(api.login.initiate({ credentials: { email, password } }));

async function firstTheatreSeats(call: ReturnType<typeof setup>["call"]) {
  const list = await call<Result<{ content: { id: string; name: string }[] }>>(
    api.listEvents.initiate(),
  );
  const eventId = list.data!.content.find((e) => e.name === "Голоса города")!.id;
  const details = await call<Result<EventDetails>>(
    api.getEvent.initiate({ eventId }, { forceRefetch: true }),
  );
  return details.data!.seats;
}

const seatAt = (seats: EventDetails["seats"], row: number, number: number) =>
  seats.find((s) => s.row === row && s.number === number)!;

describe("mock API: control data set (TZ 11.1)", () => {
  it("has exactly the free seats of the control set: row 6 seats 12 and 13, row 7 seat 12, and 2050 ₽ premium seats", async () => {
    const { call } = setup();
    const seats = await firstTheatreSeats(call);

    const free = seats.filter((s) => s.status === "AVAILABLE").map((s) => `${s.row}-${s.number}`);
    expect(free.sort()).toEqual(["5-11", "5-12", "5-13", "6-12", "6-13", "7-12"]);
  });

  it("prices come from the seat category (STANDARD 1500, PREMIUM 2050)", async () => {
    const { call } = setup();
    const list = await call<Result<{ content: { ticketPrices: Record<string, number> }[] }>>(
      api.listEvents.initiate(),
    );

    expect(list.data!.content[0].ticketPrices).toEqual({ STANDARD: 1500, PREMIUM: 2050 });
  });

  it("returns an empty list in the 'empty' scenario", async () => {
    setScenario("empty");
    const { call } = setup();

    const list = await call<Result<{ content: unknown[] }>>(api.listEvents.initiate());

    expect(list.data!.content).toEqual([]);
  });

  it("location seats share UUIDs with event seats", async () => {
    const { call } = setup();
    const seats = await firstTheatreSeats(call);
    const locations = await call<Result<{ content: { seats: { id?: string }[] }[] }>>(
      api.listLocations.initiate(),
    );

    const locationIds = new Set(locations.data!.content.flatMap((l) => l.seats.map((s) => s.id)));
    expect(seats.every((s) => locationIds.has(s.id))).toBe(true);
  });
});

describe("mock API: auth", () => {
  it("rejects a wrong password with 401 and a blocked user with 403", async () => {
    const { call } = setup();

    expect((await login(call, "buyer@test.ru", "wrong")).error?.kind).toBe("invalid-credentials");
    expect((await login(call, "blocked@test.ru")).error?.kind).toBe("account-blocked");
  });

  it("registration with a taken email gives 409", async () => {
    const { call } = setup();

    const result = await call<Result<unknown>>(
      api.register.initiate({ credentials: { email: "buyer@test.ru", password: "x" } }),
    );

    expect(result.error?.kind).toBe("email-taken");
  });

  it("users/me returns 401 for a guest and the role after login", async () => {
    const { call } = setup();
    expect((await call<Result<unknown>>(api.getCurrentUser.initiate())).error?.kind).toBe(
      "unauthorized",
    );

    await login(call, "org@test.ru");
    const me = await call<Result<{ role: string }>>(
      api.getCurrentUser.initiate(undefined, { forceRefetch: true }),
    );

    expect(me.data?.role).toBe("ORGANIZER");
  });
});

describe("mock API: orders and payment", () => {
  async function order(call: ReturnType<typeof setup>["call"], row = 6, number = 13) {
    const seats = await firstTheatreSeats(call);
    const seat = seatAt(seats, row, number);
    const created = await call<Result<{ id: string; totalPrice: number; expiresAt: string }>>(
      api.createOrder.initiate({ body: { seatIds: [seat.id] } }),
    );
    return { seat, created };
  }

  const pay = (
    call: ReturnType<typeof setup>["call"],
    orderId: string,
    method: "pm_mock_success" | "pm_mock_declined",
  ) =>
    call<Result<{ status: string }>>(
      api.payOrder.initiate({ orderId, body: { paymentMethodId: method } }),
    );

  it("requires login to create an order", async () => {
    const { call } = setup();

    expect((await order(call)).created.error?.kind).toBe("unauthorized");
  });

  it("AC-07: buying row 6 seat 13 costs 1500 and produces one ticket for that seat", async () => {
    const { call } = setup();
    await login(call);
    const { created } = await order(call);

    expect(created.data!.totalPrice).toBe(1500);
    expect(new Date(created.data!.expiresAt).getTime()).toBeGreaterThan(
      Date.now() + 14 * 60 * 1000,
    );
    expect((await pay(call, created.data!.id, "pm_mock_success")).data?.status).toBe("PAID");

    const tickets = await call<
      Result<{ content: { seat: { row: number; number: number }; price: number }[] }>
    >(api.listTickets.initiate());
    expect(tickets.data!.content).toHaveLength(1);
    expect(tickets.data!.content[0]).toMatchObject({ seat: { row: 6, number: 13 }, price: 1500 });
  });

  it("a second order for the same seat gets 409 seat-conflict", async () => {
    const { call } = setup();
    await login(call);
    await order(call);

    expect((await order(call)).created.error?.kind).toBe("seat-conflict");
  });

  it("AC-08: a declined payment cancels the order, frees the seat and creates no ticket", async () => {
    const { call } = setup();
    await login(call);
    const { created, seat } = await order(call);

    expect((await pay(call, created.data!.id, "pm_mock_declined")).error?.kind).toBe(
      "payment-declined",
    );

    const seats = await firstTheatreSeats(call);
    expect(seatAt(seats, seat.row, seat.number).status).toBe("AVAILABLE");
    const tickets = await call<Result<{ content: unknown[] }>>(api.listTickets.initiate());
    expect(tickets.data!.content).toHaveLength(0);
  });

  it("'payment-declined' scenario declines even the success method", async () => {
    setScenario("payment-declined");
    const { call } = setup();
    await login(call);
    const { created } = await order(call);

    expect((await pay(call, created.data!.id, "pm_mock_success")).error?.kind).toBe(
      "payment-declined",
    );
  });

  it("'seat-conflict' scenario rejects every order", async () => {
    setScenario("seat-conflict");
    const { call } = setup();
    await login(call);

    expect((await order(call)).created.error?.kind).toBe("seat-conflict");
  });

  it("an order cannot be paid twice", async () => {
    const { call } = setup();
    await login(call);
    const { created } = await order(call);
    await pay(call, created.data!.id, "pm_mock_success");

    expect((await pay(call, created.data!.id, "pm_mock_success")).error?.status).toBe(409);
  });

  it("the seat taken by a pending order is RESERVED for others", async () => {
    const { call } = setup();
    await login(call);
    const { seat } = await order(call);

    const seats = await firstTheatreSeats(call);
    expect(seatAt(seats, seat.row, seat.number).status).toBe("RESERVED");
  });
});
