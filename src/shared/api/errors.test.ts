import { describe, expect, it } from "vitest";

import { normalizeError } from "./errors";
import type { ApiErrorKind, RequestDescriptor } from "./errors";

const get = (path: string): RequestDescriptor => ({ method: "GET", path });
const post = (path: string): RequestDescriptor => ({ method: "POST", path });

describe("normalizeError", () => {
  it("maps a failed fetch to a network error", () => {
    expect(normalizeError({ status: "FETCH_ERROR", error: "Failed to fetch" }).kind).toBe(
      "network",
    );
  });

  it("maps a timeout to a network error", () => {
    expect(normalizeError({ status: "TIMEOUT_ERROR", error: "timeout" }).kind).toBe("network");
  });

  it.each([
    [400, "validation"],
    [401, "unauthorized"],
    [403, "forbidden"],
    [404, "not-found"],
    [500, "server"],
    [503, "server"],
  ])("maps HTTP %i to %s", (status, kind) => {
    expect(normalizeError({ status, data: null }, get("/api/events"))).toMatchObject({
      kind,
      status,
    });
  });

  it("maps an unexpected status to unknown and keeps the status", () => {
    expect(normalizeError({ status: 418, data: null })).toMatchObject({
      kind: "unknown",
      status: 418,
    });
  });

  it("maps a non-HTTP serialized error to unknown", () => {
    expect(normalizeError({ message: "boom" }).kind).toBe("unknown");
  });

  it("keeps the raw server message separate from the user-facing one", () => {
    const error = normalizeError({ status: 404, data: { message: "Event not found" } });
    expect(error.serverMessage).toBe("Event not found");
    expect(error.message).toBe("Ничего не найдено.");
  });

  it.each<[RequestDescriptor, number, ApiErrorKind]>([
    [post("/api/auth/login"), 401, "invalid-credentials"],
    [post("/api/auth/login"), 403, "account-blocked"],
    [post("/api/auth/register"), 409, "email-taken"],
    [post("/api/orders"), 409, "seat-conflict"],
    [post("/api/orders/e5508400-e29b/pay"), 409, "order-expired"],
    [post("/api/orders/e5508400-e29b/pay"), 402, "payment-declined"],
  ])("maps %o with status %i to %s", (request, status, kind) => {
    expect(normalizeError({ status, data: null }, request)).toMatchObject({ kind, status });
  });

  it("does not treat a wrong password as an expired session", () => {
    expect(normalizeError({ status: 401, data: null }, post("/api/auth/login")).kind).not.toBe(
      "unauthorized",
    );
    expect(normalizeError({ status: 401, data: null }, get("/api/users/me")).kind).toBe(
      "unauthorized",
    );
  });

  it("applies endpoint rules only to the matching method, path and status", () => {
    expect(normalizeError({ status: 409, data: null }, get("/api/orders")).kind).toBe("unknown");
    expect(normalizeError({ status: 409, data: null }, post("/api/events")).kind).toBe("unknown");
    expect(normalizeError({ status: 500, data: null }, post("/api/orders")).kind).toBe("server");
  });
});
