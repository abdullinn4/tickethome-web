import { describe, expect, it } from "vitest";

import { enhancedApi } from "../enhanced-api";

describe("generated API", () => {
  it("registers all endpoints from openapi.yaml on baseApi", () => {
    const endpoints = Object.keys(enhancedApi.endpoints).sort();
    expect(endpoints).toHaveLength(15);
    for (const name of ["listEvents", "getEvent", "listLocations", "createOrder", "payOrder", "listTickets", "getCurrentUser", "login", "register"]) {
      expect(endpoints).toContain(name);
    }
  });

  it("queries hit /api/... paths", async () => {
    const calls: string[] = [];
    const original = globalThis.fetch;
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      calls.push(String(typeof input === "object" && "url" in input ? input.url : input));
      return new Response(JSON.stringify({ content: [] }), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    }) as typeof fetch;
    try {
      const { makeStore } = await import("@/app/store");
      const store = makeStore();
      await store.dispatch(enhancedApi.endpoints.listEvents.initiate());
      await store.dispatch(enhancedApi.endpoints.getEvent.initiate({ eventId: "evt-1" }));
    } finally {
      globalThis.fetch = original;
    }
    expect(calls.some((u) => u.endsWith("/api/events"))).toBe(true);
    expect(calls.some((u) => u.endsWith("/api/events/evt-1"))).toBe(true);
  });
});
