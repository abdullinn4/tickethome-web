import { describe, expect, it } from "vitest";

import {
  defaultFilters,
  filtersToSearch,
  parseBudgetParam,
  searchParamsToFilters,
  searchToFilters,
} from "./search-params";
import type { SearchFilters } from "./schema";

describe("defaultFilters", () => {
  it("uses the fixed reference date for deterministic defaults", () => {
    const filters = defaultFilters(new Date("2026-12-22T12:00:00Z"));
    expect(filters).toEqual({
      city: "Казань",
      date: "2026-12-22",
      category: "any",
      budgetRubles: 2000,
    });
  });
});

describe("filtersToSearch", () => {
  it("serializes all fields, omitting the 'any' category", () => {
    const filters: SearchFilters = {
      city: "Казань",
      date: "2026-12-22",
      category: "any",
      budgetRubles: 2000,
    };
    const search = filtersToSearch(filters);
    expect(search).toContain("budget=2000");
    expect(search).toContain("date=2026-12-22");
    expect(search).not.toContain("category");
    expect(search).not.toContain("budgetRubles");
  });

  it("includes a non-default category", () => {
    const filters: SearchFilters = {
      city: "Казань",
      date: "2026-12-22",
      category: "theater",
      budgetRubles: 2000,
    };
    expect(filtersToSearch(filters)).toContain("category=theater");
  });
});

describe("searchToFilters", () => {
  it("round-trips through filtersToSearch", () => {
    const filters: SearchFilters = {
      city: "Казань",
      date: "2099-01-15",
      category: "music",
      budgetRubles: 1500,
    };
    expect(searchToFilters(filtersToSearch(filters))).toEqual(filters);
  });

  it("returns defaults for an empty string", () => {
    expect(searchToFilters("", new Date("2026-12-22T12:00:00Z"))).toEqual(
      defaultFilters(new Date("2026-12-22T12:00:00Z")),
    );
  });

  it.each(["?budget=abc", "?category=hack", "?date=2020-01-01", "?budget=99.5"])(
    "falls back to defaults for broken params: %s",
    (search) => {
      const result = searchToFilters(search, new Date("2026-12-22T12:00:00Z"));
      expect(result).toEqual(defaultFilters(new Date("2026-12-22T12:00:00Z")));
    },
  );

  it("keeps valid partial params and fills the rest with defaults", () => {
    const result = searchToFilters("?budget=1500", new Date("2026-12-22T12:00:00Z"));
    expect(result.budgetRubles).toBe(1500);
    expect(result.city).toBe("Казань");
    expect(result.category).toBe("any");
  });
});

describe("searchParamsToFilters", () => {
  const now = new Date("2026-12-22T12:00:00Z");

  it("reads the Next.js searchParams object", () => {
    expect(searchParamsToFilters({ budget: "1500", category: "theater" }, now)).toMatchObject({
      budgetRubles: 1500,
      category: "theater",
    });
  });

  it("takes the first value of a repeated param", () => {
    expect(searchParamsToFilters({ budget: ["1500", "9999"] }, now).budgetRubles).toBe(1500);
  });

  it("ignores undefined values", () => {
    expect(searchParamsToFilters({ budget: undefined }, now)).toEqual(defaultFilters(now));
  });
});

describe("parseBudgetParam", () => {
  it("parses a valid budget", () => {
    expect(parseBudgetParam("1500")).toBe(1500);
    expect(parseBudgetParam(["2000", "1"])).toBe(2000);
  });

  it.each([undefined, "", "  ", "abc", "0", "-5", "99.5", "2000000"])(
    "returns undefined for %j",
    (value) => {
      expect(parseBudgetParam(value)).toBeUndefined();
    },
  );
});
