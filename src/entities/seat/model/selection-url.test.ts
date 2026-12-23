import { describe, expect, it } from "vitest";

import { safeReturnTo } from "@/shared/lib/return-to";

import { buildSeatReturnTo, parseSeatsParam } from "./selection-url";

const EVENT = "00000000-0000-4000-8000-000000000200";

describe("parseSeatsParam", () => {
  it("splits a comma-separated list of ids", () => {
    expect(parseSeatsParam("a-1,b-2")).toEqual(["a-1", "b-2"]);
  });

  it("returns nothing for a missing or empty param", () => {
    expect(parseSeatsParam(undefined)).toEqual([]);
    expect(parseSeatsParam("")).toEqual([]);
  });

  it("takes the first value when the param is repeated", () => {
    expect(parseSeatsParam(["a", "b"])).toEqual(["a"]);
  });

  it("drops junk, duplicates and values that do not look like ids", () => {
    expect(parseSeatsParam("a,a,<script>,b c,,x/y,ok-1")).toEqual(["a", "ok-1"]);
  });

  it("limits the number of seats", () => {
    const many = Array.from({ length: 50 }, (_, i) => `s${i}`).join(",");
    expect(parseSeatsParam(many)).toHaveLength(20);
  });
});

describe("buildSeatReturnTo", () => {
  it("points at the same show with the chosen seats and budget", () => {
    expect(buildSeatReturnTo({ eventId: EVENT, budgetRubles: 2000, seatIds: ["a", "b"] })).toBe(
      `/events/${EVENT}?budget=2000&seats=a%2Cb#seats`,
    );
  });

  it("omits what is not set", () => {
    expect(buildSeatReturnTo({ eventId: EVENT, seatIds: [] })).toBe(`/events/${EVENT}#seats`);
  });

  it("produces a path that is accepted as a safe returnTo (no open redirect)", () => {
    const path = buildSeatReturnTo({ eventId: EVENT, budgetRubles: 2000, seatIds: ["a"] });
    expect(safeReturnTo(path)).toBe(path);
  });

  it("round-trips: seats written to the URL are read back", () => {
    const path = buildSeatReturnTo({ eventId: EVENT, seatIds: ["a-1", "b-2"] });
    const seats = new URL(path, "http://x").searchParams.get("seats") ?? undefined;
    expect(parseSeatsParam(seats)).toEqual(["a-1", "b-2"]);
  });
});
