import { describe, expect, it } from "vitest";

import { formatShowDateTime, VENUE_TIME_ZONE } from "./date";

// Фиксированный «текущий момент»: 16 декабря 2026, 15:00 по Казани (12:00 UTC).
const NOW = new Date("2026-12-16T12:00:00Z");

describe("formatShowDateTime", () => {
  it("returns «Сегодня, HH:mm» for a show on the same venue day", () => {
    expect(formatShowDateTime("2026-12-16T19:00:00+03:00", VENUE_TIME_ZONE, NOW)).toBe(
      "Сегодня, 19:00",
    );
  });

  it("returns «d MMMM, HH:mm» for a show on another day", () => {
    expect(formatShowDateTime("2026-12-13T19:00:00+03:00", VENUE_TIME_ZONE, NOW)).toBe(
      "13 декабря, 19:00",
    );
  });

  it("decides «today» by the venue day, not by UTC", () => {
    // «Сейчас» в Казани уже 00:30 17 декабря, хотя в UTC ещё 16 декабря.
    const justAfterMidnightInKazan = new Date("2026-12-16T21:30:00Z");
    // Показ вечером 17 декабря по Казани: в UTC это тоже 17 декабря.
    // Если бы «сегодня» считалось по UTC, даты различались бы и формат был бы другим.
    expect(
      formatShowDateTime("2026-12-17T19:00:00+03:00", VENUE_TIME_ZONE, justAfterMidnightInKazan),
    ).toBe("Сегодня, 19:00");
  });

  it("uses the venue timezone for the time of day, not the viewer's one", () => {
    // 19:00 в Казани — это 16:00 UTC. Формат должен показать именно казанские 19:00
    // независимо от пояса машины, на которой выполняется код.
    expect(formatShowDateTime("2026-12-16T16:00:00Z", VENUE_TIME_ZONE, NOW)).toBe("Сегодня, 19:00");
  });

  it("uses VENUE_TIME_ZONE by default", () => {
    expect(formatShowDateTime("2026-12-16T19:00:00+03:00", undefined, NOW)).toBe("Сегодня, 19:00");
  });
});
