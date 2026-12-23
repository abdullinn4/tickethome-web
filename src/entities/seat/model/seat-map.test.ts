import { describe, expect, it } from "vitest";

import type { EventSeat, SeatShape } from "@/shared/api";

import { buildSeatMap, isSelectable, rowCenterSeatIds } from "./seat-map";
import type { BuildSeatMapInput } from "./seat-map";

const square = (x: number, y: number) => [
  { x, y },
  { x: x + 30, y },
  { x: x + 30, y: y + 30 },
  { x, y: y + 30 },
];

const shape = (id: string, row: number, number: number): SeatShape => ({
  id,
  row,
  number,
  category: "STANDARD",
  coordinates: square(number * 36, row * 36),
});

const seat = (
  id: string,
  row: number,
  number: number,
  patch: Partial<EventSeat> = {},
): EventSeat => ({
  id,
  row,
  number,
  category: "STANDARD",
  status: "AVAILABLE",
  ...patch,
});

function build(patch: Partial<BuildSeatMapInput> = {}) {
  return buildSeatMap({
    eventSeats: [seat("a", 1, 1), seat("b", 1, 2), seat("c", 1, 3)],
    locationSeats: [shape("a", 1, 1), shape("b", 1, 2), shape("c", 1, 3)],
    ticketPrices: { STANDARD: 1500, PREMIUM: 2050 },
    ...patch,
  });
}

const stateOf = (model: ReturnType<typeof build>, id: string) =>
  model.seats.find((s) => s.id === id)?.state;

describe("buildSeatMap states", () => {
  it("marks a seat priced exactly at the budget as in budget (boundary included)", () => {
    const model = build({ ticketPrices: { STANDARD: 2000 }, budgetRubles: 2000 });

    expect(stateOf(model, "a")).toBe("available-in-budget");
  });

  it("marks a seat over the budget (AC-02: 1950 + 100 fee = 2050 > 2000)", () => {
    const model = build({ ticketPrices: { STANDARD: 2050 }, budgetRubles: 2000 });

    expect(model.seats[0].priceRubles).toBe(2050);
    expect(stateOf(model, "a")).toBe("available-over-budget");
  });

  it("treats every free seat as in budget when no budget is given", () => {
    expect(stateOf(build({ ticketPrices: { STANDARD: 999_999 } }), "a")).toBe(
      "available-in-budget",
    );
  });

  it.each(["RESERVED", "SOLD"] as const)("marks a %s seat as unavailable", (status) => {
    const model = build({ eventSeats: [seat("a", 1, 1, { status })] });

    expect(stateOf(model, "a")).toBe("unavailable");
    expect(isSelectable(model.seats[0])).toBe(false);
  });

  it("marks a seat whose category has no price as unavailable", () => {
    const model = build({ ticketPrices: { PREMIUM: 3000 } });

    expect(model.seats[0].priceRubles).toBeUndefined();
    expect(stateOf(model, "a")).toBe("unavailable");
  });

  it("marks selected seats", () => {
    const model = build({ selectedSeatIds: ["b"] });

    expect(stateOf(model, "b")).toBe("selected");
    expect(stateOf(model, "a")).toBe("available-in-budget");
  });

  it("drops the selection of a seat that has just been taken", () => {
    const model = build({
      eventSeats: [seat("a", 1, 1, { status: "SOLD" })],
      selectedSeatIds: ["a"],
    });

    expect(stateOf(model, "a")).toBe("unavailable");
  });

  it("highlights the server-recommended seat, and selection wins over it", () => {
    expect(stateOf(build({ recommendedSeatId: "b" }), "b")).toBe("recommended");
    expect(stateOf(build({ recommendedSeatId: "b", selectedSeatIds: ["b"] }), "b")).toBe(
      "selected",
    );
  });

  it("does not recommend a seat over the budget", () => {
    const model = build({
      ticketPrices: { STANDARD: 2050 },
      budgetRubles: 2000,
      recommendedSeatId: "a",
    });

    expect(stateOf(model, "a")).toBe("available-over-budget");
  });

  it("keeps over-budget seats selectable so the user can still choose them", () => {
    const model = build({ ticketPrices: { STANDARD: 2050 }, budgetRubles: 2000 });

    expect(isSelectable(model.seats[0])).toBe(true);
  });
});

describe("buildSeatMap geometry", () => {
  it("sorts seats by row, then number, and lists rows", () => {
    const model = build({
      eventSeats: [seat("c", 2, 1), seat("b", 1, 2), seat("a", 1, 1)],
      locationSeats: [shape("a", 1, 1), shape("b", 1, 2), shape("c", 2, 1)],
    });

    expect(model.seats.map((s) => s.id)).toEqual(["a", "b", "c"]);
    expect(model.rows).toEqual([1, 2]);
  });

  it("matches geometry by row and number when the hall has no seat ids", () => {
    const model = build({
      locationSeats: [
        { ...shape("x", 1, 1), id: undefined },
        { ...shape("y", 1, 2), id: undefined },
        { ...shape("z", 1, 3), id: undefined },
      ],
    });

    expect(model.seats).toHaveLength(3);
    expect(model.seats[0].coordinates).toEqual(square(36, 36));
  });

  it("skips seats that have no geometry", () => {
    const model = build({ locationSeats: [shape("a", 1, 1)] });

    expect(model.seats.map((s) => s.id)).toEqual(["a"]);
  });

  it("computes the viewBox around all seats", () => {
    const model = build();

    expect(model.viewBox).toEqual({ x: 36, y: 36, width: 2 * 36 + 30, height: 30 });
  });

  it("returns an empty model for an empty hall", () => {
    const model = build({ eventSeats: [], locationSeats: [] });

    expect(model.seats).toEqual([]);
    expect(model.viewBox).toEqual({ x: 0, y: 0, width: 0, height: 0 });
  });
});

describe("rowCenterSeatIds", () => {
  it("returns the middle seat of a row with an odd number of seats", () => {
    expect([...rowCenterSeatIds(build())]).toEqual(["b"]);
  });

  it("returns the two middle seats of a row with an even number of seats", () => {
    const model = build({
      eventSeats: [seat("a", 1, 1), seat("b", 1, 2), seat("c", 1, 3), seat("d", 1, 4)],
      locationSeats: [shape("a", 1, 1), shape("b", 1, 2), shape("c", 1, 3), shape("d", 1, 4)],
    });

    expect([...rowCenterSeatIds(model)].sort()).toEqual(["b", "c"]);
  });

  it("finds the center of every row separately", () => {
    const model = build({
      eventSeats: [seat("a", 1, 1), seat("b", 2, 1)],
      locationSeats: [shape("a", 1, 1), shape("b", 2, 1)],
    });

    expect([...rowCenterSeatIds(model)].sort()).toEqual(["a", "b"]);
  });
});

describe("buildSeatMap with the control data set (mocks)", () => {
  it("finds the three affordable seats and the over-budget row for a 2000 budget", async () => {
    const eventId = "00000000-0000-4000-8000-000000000200";
    const event = await (await fetch(`http://api.test/api/events/${eventId}`)).json();
    const { content } = await (await fetch("http://api.test/api/locations")).json();
    const location = content.find((l: { id: string }) => l.id === event.location.id);

    const model = buildSeatMap({
      eventSeats: event.seats,
      locationSeats: location.seats,
      ticketPrices: event.ticketPrices,
      budgetRubles: 2000,
    });

    const free = model.seats.filter((s) => s.state === "available-in-budget");
    expect(free.map((s) => [s.row, s.number])).toEqual([
      [6, 12],
      [6, 13],
      [7, 12],
    ]);
    expect(
      model.seats.some((s) => s.state === "available-over-budget" && s.priceRubles === 2050),
    ).toBe(true);
  });
});
