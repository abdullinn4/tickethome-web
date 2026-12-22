import { describe, expect, it } from "vitest";

import { safeReturnTo } from "./return-to";

describe("safeReturnTo", () => {
  it.each(["/", "/events/1", "/events/1?seat=12&tab=a", "/tickets#top"])(
    "keeps relative path %s",
    (path) => {
      expect(safeReturnTo(path)).toBe(path);
    },
  );

  it.each([
    "https://evil.com",
    "http://evil.com/path",
    "//evil.com",
    "/\\evil.com",
    "\\\\evil.com",
    "javascript:alert(1)",
    "evil.com",
    "/path\r\nSet-Cookie: a=b",
    "/\tpath",
    "",
  ])("falls back for unsafe value %j", (value) => {
    expect(safeReturnTo(value)).toBe("/");
  });

  it("falls back for null and undefined, and supports a custom fallback", () => {
    expect(safeReturnTo(null)).toBe("/");
    expect(safeReturnTo(undefined, "/tickets")).toBe("/tickets");
  });
});
