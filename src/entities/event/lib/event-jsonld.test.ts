import { describe, expect, it } from "vitest";

import type { EventDetails } from "@/shared/api";

import { buildEventJsonLd } from "./event-jsonld";

const event: EventDetails = {
  id: "evt-1",
  organizerId: "org-1",
  name: "Голоса города",
  description: "Спектакль",
  location: { id: "loc-1", name: "Малая сцена", address: "Казань, Примерная, 1" },
  images: [],
  videos: [],
  startsAt: "2099-12-13T16:00:00.000Z",
  endsAt: "2099-12-13T18:00:00.000Z",
  ticketPrices: { STANDARD: 1500 },
  seats: [],
  createdAt: "2026-01-01T00:00:00.000Z",
};

describe("buildEventJsonLd", () => {
  it("builds a valid schema.org Event", () => {
    const parsed = JSON.parse(buildEventJsonLd(event));

    expect(parsed["@type"]).toBe("Event");
    expect(parsed.name).toBe("Голоса города");
    expect(parsed.location["@type"]).toBe("Place");
    expect(parsed.startDate).toBe(event.startsAt);
  });

  it("escapes '<' so injected markup cannot break out of the script tag", () => {
    const output = buildEventJsonLd({ ...event, name: '</script><script>alert("xss")' });

    expect(output).not.toContain("</script>");
    expect(output).not.toContain("<");
    expect(JSON.parse(output).name).toBe('</script><script>alert("xss")');
  });

  it("includes the image only when present", () => {
    expect(JSON.parse(buildEventJsonLd(event)).image).toBeUndefined();
    expect(JSON.parse(buildEventJsonLd({ ...event, images: ["/poster.jpg"] })).image).toEqual([
      "/poster.jpg",
    ]);
  });
});
