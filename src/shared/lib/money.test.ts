import { describe, expect, it } from "vitest";

import { formatMoney, isWithinBudget, totalPriceRubles } from "./money";

describe("formatMoney", () => {
  it("formats rubles with the ₽ sign", () => {
    expect(formatMoney(1500)).toBe("1 500 ₽");
  });

  it("formats zero", () => {
    expect(formatMoney(0)).toBe("0 ₽");
  });
});

describe("totalPriceRubles", () => {
  it("adds the fee to the nominal", () => {
    expect(totalPriceRubles(1950, 100)).toBe(2050);
  });
});

describe("isWithinBudget", () => {
  // Контрольный пример из ТЗ: бюджет сравнивается с полной ценой (номинал + сбор).
  it("accepts a full price equal to the budget: 2000 ₽ within 2000 ₽", () => {
    expect(isWithinBudget(totalPriceRubles(2000, 0), 2000)).toBe(true);
  });

  it("rejects 1950 ₽ nominal + 100 ₽ fee against a 2000 ₽ budget", () => {
    const fullPrice = totalPriceRubles(1950, 100);
    expect(fullPrice).toBe(2050);
    expect(isWithinBudget(fullPrice, 2000)).toBe(false);
  });

  it("rejects a price one ruble above the budget", () => {
    expect(isWithinBudget(2001, 2000)).toBe(false);
  });
});
