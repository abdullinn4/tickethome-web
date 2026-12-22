import { describe, expect, it } from "vitest";

import { todayIsoDate } from "@/shared/lib/date";

import { searchEventsSchema } from "./schema";

const valid = {
  city: "Казань",
  date: todayIsoDate(),
  category: "any" as const,
  budgetRubles: 2000,
};

function validate(patch: Partial<typeof valid> = {}) {
  return searchEventsSchema.safeParse({ ...valid, ...patch });
}

describe("searchEventsSchema", () => {
  it("accepts valid filters", () => {
    expect(validate().success).toBe(true);
  });

  it.each([0, -100, 1500.5, Number.NaN])("rejects budget %s", (budgetRubles) => {
    expect(validate({ budgetRubles }).success).toBe(false);
  });

  it("accepts budget of 1 ruble as the lower boundary", () => {
    expect(validate({ budgetRubles: 1 }).success).toBe(true);
  });

  it("rejects a date in the past", () => {
    expect(validate({ date: "2020-01-01" }).success).toBe(false);
  });

  it("accepts today and a future date", () => {
    expect(validate({ date: todayIsoDate() }).success).toBe(true);
    expect(validate({ date: "2099-12-31" }).success).toBe(true);
  });

  it("rejects an unknown category", () => {
    expect(validate({ category: "hack" as never }).success).toBe(false);
  });

  it("rejects an empty city", () => {
    expect(validate({ city: "" }).success).toBe(false);
  });

  it("reports budget errors in Russian", () => {
    const result = validate({ budgetRubles: Number.NaN });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].message).toBe("Введите сумму");
    }
  });
});
