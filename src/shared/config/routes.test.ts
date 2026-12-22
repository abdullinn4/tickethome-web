import { describe, expect, it } from "vitest";

import { isProtectedPath } from "./routes";

describe("isProtectedPath", () => {
  it.each([
    "/tickets",
    "/profile",
    "/checkout/123",
    "/organizer",
    "/organizer/events/1",
    "/admin/users",
  ])("protects %s", (path) => expect(isProtectedPath(path)).toBe(true));

  it.each(["/", "/login", "/events/1", "/ticketsX", "/administrator"])("leaves %s public", (path) =>
    expect(isProtectedPath(path)).toBe(false),
  );
});
