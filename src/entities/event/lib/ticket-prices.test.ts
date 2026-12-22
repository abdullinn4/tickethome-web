import { describe, expect, it } from "vitest";

import { minTicketPrice } from "./ticket-prices";

describe("minTicketPrice", () => {
  it("returns the lowest price", () => {
    expect(minTicketPrice({ STANDARD: 1500, PREMIUM: 3000 })).toBe(1500);
  });

  it("returns undefined for an empty price map", () => {
    expect(minTicketPrice({})).toBeUndefined();
  });
});
