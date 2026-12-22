import { afterEach, describe, expect, it, vi } from "vitest";

import { sessionStarted } from "@/entities/user";
import { baseApi } from "@/shared/api";

import { makeStore } from "./store";

const testApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    ping: build.query<{ ok: boolean }, void>({ query: () => "/ping" }),
    probeLogin: build.mutation<unknown, void>({
      query: () => ({ url: "/api/auth/login", method: "POST", body: {} }),
    }),
  }),
});

const jsonResponse = (body: unknown, status: number) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });

afterEach(() => {
  vi.restoreAllMocks();
});

describe("store with baseQuery", () => {
  it("returns data on success", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(jsonResponse({ ok: true }, 200));
    const store = makeStore();

    const result = await store.dispatch(testApi.endpoints.ping.initiate());

    expect(result.data).toEqual({ ok: true });
  });

  it("normalizes a network failure", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new TypeError("Failed to fetch"));
    const store = makeStore();

    const result = await store.dispatch(testApi.endpoints.ping.initiate());

    expect(result.error).toMatchObject({ kind: "network" });
  });

  it("on 401 returns an unauthorized error and ends the session", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(jsonResponse({ message: "Access token has expired" }, 401));
    const store = makeStore();
    store.dispatch(sessionStarted({ role: "PURCHASER" }));

    const result = await store.dispatch(testApi.endpoints.ping.initiate());

    expect(result.error).toMatchObject({ kind: "unauthorized", status: 401 });
    expect(store.getState().session.status).toBe("guest");
  });

  it("on 401 from login reports invalid credentials and keeps the session untouched", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(jsonResponse({ message: "Invalid email or password" }, 401));
    const store = makeStore();
    store.dispatch(sessionStarted({ role: "PURCHASER" }));

    const result = await store.dispatch(testApi.endpoints.probeLogin.initiate());

    expect(result).toMatchObject({ error: { kind: "invalid-credentials", status: 401 } });
    expect(store.getState().session.status).toBe("authenticated");
  });
});
