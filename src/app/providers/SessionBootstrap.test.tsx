import { render, waitFor } from "@testing-library/react";
import { Provider } from "react-redux";
import { afterEach, describe, expect, it, vi } from "vitest";

import { makeStore } from "@/app/store";

import { SessionBootstrap } from "./SessionBootstrap";

const jsonResponse = (body: unknown, status: number) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

function setup() {
  const store = makeStore();
  render(
    <Provider store={store}>
      <SessionBootstrap />
    </Provider>,
  );
  return store;
}

afterEach(() => vi.restoreAllMocks());

describe("SessionBootstrap", () => {
  it("starts the session with the role from /api/users/me", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      jsonResponse(
        {
          id: "1",
          email: "a@b.c",
          role: "ORGANIZER",
          blocked: false,
          createdAt: "2026-01-01T00:00:00Z",
        },
        200,
      ),
    );

    const store = setup();

    await waitFor(() =>
      expect(store.getState().session).toEqual({ status: "authenticated", role: "ORGANIZER" }),
    );
  });

  it("marks the visitor as guest on 401", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(jsonResponse({ message: "no token" }, 401));

    const store = setup();

    await waitFor(() => expect(store.getState().session.status).toBe("guest"));
  });
});
