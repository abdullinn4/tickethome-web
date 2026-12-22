// @vitest-environment node
import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";

import { SESSION_COOKIE } from "@/shared/api/server/session-cookie";

import { proxy } from "./proxy";

const at = (path: string, cookie?: string) =>
  new NextRequest(`http://localhost:3000${path}`, cookie ? { headers: { cookie } } : undefined);

describe("proxy", () => {
  it("redirects a guest from a protected path to login with returnTo", () => {
    const response = proxy(at("/tickets?tab=past"));

    expect(response.status).toBe(307);
    const location = new URL(response.headers.get("location") ?? "");
    expect(location.pathname).toBe("/login");
    expect(location.searchParams.get("returnTo")).toBe("/tickets?tab=past");
  });

  it.each(["/organizer", "/organizer/events/1", "/admin", "/checkout/5", "/profile"])(
    "redirects a guest from %s",
    (path) => {
      expect(proxy(at(path)).headers.get("location")).toContain("/login");
    },
  );

  it("lets a user with a session cookie through", () => {
    const response = proxy(at("/organizer", `${SESSION_COOKIE}=tok`));

    expect(response.headers.get("location")).toBeNull();
  });

  it("leaves public paths alone for guests", () => {
    for (const path of ["/", "/login", "/events/1"]) {
      expect(proxy(at(path)).headers.get("location")).toBeNull();
    }
  });
});
