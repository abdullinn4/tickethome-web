import { afterEach, describe, expect, it, vi } from "vitest";

import { buildEventMetadata } from "./metadata";

const params = Promise.resolve({ eventId: "evt-1" });

const savedApiBaseUrl = process.env.API_BASE_URL;

afterEach(() => {
  vi.unstubAllGlobals();
  process.env.API_BASE_URL = savedApiBaseUrl;
});

describe("buildEventMetadata", () => {
  it("uses the event name as the title when the backend answers", async () => {
    process.env.API_BASE_URL = "http://backend.test";
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        Response.json({
          id: "evt-1",
          name: "Голоса города",
          location: { id: "l", name: "Малая сцена", address: "Казань" },
        }),
      ),
    );

    const metadata = await buildEventMetadata({ params });

    expect(metadata.title).toBe("Голоса города");
    expect(String(metadata.description)).toContain("Малая сцена");
  });

  it("falls back to a generic title when the backend is unreachable", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new Error("network down");
      }),
    );

    const metadata = await buildEventMetadata({ params });

    expect(metadata.title).toBe("Показ");
  });
});
