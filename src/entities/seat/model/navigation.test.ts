import { describe, expect, it } from "vitest";

import { findSeatInDirection } from "./navigation";
import type { SeatView } from "./seat-map";

function seat(id: string, row: number, number: number): SeatView {
  const x = number * 36;
  const y = row * 36;
  return {
    id,
    row,
    number,
    category: "STANDARD",
    priceRubles: 1500,
    state: "available-in-budget",
    coordinates: [
      { x, y },
      { x: x + 30, y },
      { x: x + 30, y: y + 30 },
      { x, y: y + 30 },
    ],
  };
}

// Ряд 1: a1 a2 a3; ряд 2: b1 b2 (нет третьего); ряд 4: d3 (ряд 3 пропущен)
const seats = [
  seat("a1", 1, 1),
  seat("a2", 1, 2),
  seat("a3", 1, 3),
  seat("b1", 2, 1),
  seat("b2", 2, 2),
  seat("d3", 4, 3),
];

const id = (direction: Parameters<typeof findSeatInDirection>[2], from: string) =>
  findSeatInDirection(seats, from, direction)?.id;

describe("findSeatInDirection", () => {
  it("moves along the row", () => {
    expect(id("right", "a1")).toBe("a2");
    expect(id("left", "a3")).toBe("a2");
  });

  it("stops at the edge of the row", () => {
    expect(id("left", "a1")).toBeUndefined();
    expect(id("right", "b2")).toBeUndefined();
  });

  it("moves to the same column in the adjacent row", () => {
    expect(id("down", "a2")).toBe("b2");
    expect(id("up", "b1")).toBe("a1");
  });

  it("picks the closest seat horizontally when the adjacent row is shorter", () => {
    expect(id("down", "a3")).toBe("b2");
  });

  it("skips an empty row", () => {
    expect(id("down", "b2")).toBe("d3");
    expect(id("up", "d3")).toBe("b2");
  });

  it("returns undefined when there is nothing in that direction or the seat is unknown", () => {
    expect(id("up", "a1")).toBeUndefined();
    expect(id("down", "d3")).toBeUndefined();
    expect(id("right", "nope")).toBeUndefined();
  });
});
