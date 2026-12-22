// @vitest-environment node
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { MockInstance } from "vitest";

import { handleAuth } from "./auth-handler";
import { proxyToBackend } from "./proxy-handler";
import { SESSION_COOKIE } from "./session-cookie";

const HOST = "http://localhost:3000";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

function request(
  path: string,
  init: { method?: string; headers?: Record<string, string>; body?: string } = {},
) {
  return new NextRequest(`${HOST}${path}`, init);
}

let fetchMock: MockInstance<typeof fetch>;

beforeEach(() => {
  vi.stubEnv("API_BASE_URL", "http://backend.test");
  fetchMock = vi.spyOn(globalThis, "fetch");
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("handleAuth", () => {
  const login = (headers: Record<string, string> = { origin: HOST }) =>
    request("/api/auth/login", {
      method: "POST",
      headers,
      body: JSON.stringify({ email: "a@b.c", password: "x" }),
    });

  it("puts the token into an httpOnly cookie and does not return it to the browser", async () => {
    fetchMock.mockResolvedValue(json({ accessToken: "secret-jwt" }));

    const response = await handleAuth(login(), "/api/auth/login");

    expect(response.status).toBe(200);
    expect(await response.text()).not.toContain("secret-jwt");
    const cookie = response.headers.get("set-cookie") ?? "";
    expect(cookie).toContain(`${SESSION_COOKIE}=secret-jwt`);
    expect(cookie).toMatch(/httponly/i);
    expect(cookie).toMatch(/samesite=lax/i);
    expect(fetchMock.mock.calls[0][0]).toBe("http://backend.test/api/auth/login");
  });

  it("passes backend errors through without setting a cookie", async () => {
    fetchMock.mockResolvedValue(json({ message: "Invalid email or password" }, 401));

    const response = await handleAuth(login(), "/api/auth/login");

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ message: "Invalid email or password" });
    expect(response.headers.get("set-cookie")).toBeNull();
  });

  it("rejects a cross-site request before calling the backend", async () => {
    const response = await handleAuth(login({ origin: "https://evil.com" }), "/api/auth/login");

    expect(response.status).toBe(403);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("answers 502 when the backend is unreachable", async () => {
    fetchMock.mockRejectedValue(new TypeError("fetch failed"));

    expect((await handleAuth(login(), "/api/auth/login")).status).toBe(502);
  });

  it("answers 502 when the backend returns no token", async () => {
    fetchMock.mockResolvedValue(json({}));

    expect((await handleAuth(login(), "/api/auth/login")).status).toBe(502);
  });
});

describe("proxyToBackend", () => {
  it("adds the bearer token from the cookie", async () => {
    fetchMock.mockResolvedValue(json({ id: "1" }));

    await proxyToBackend(
      request("/api/users/me?x=1", { headers: { cookie: `${SESSION_COOKIE}=tok` } }),
    );

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("http://backend.test/api/users/me?x=1");
    expect(new Headers(init?.headers).get("authorization")).toBe("Bearer tok");
  });

  it("does not forward the browser Authorization header or cookies", async () => {
    fetchMock.mockResolvedValue(json({}));

    await proxyToBackend(
      request("/api/events", { headers: { authorization: "Bearer forged", cookie: "other=1" } }),
    );

    const headers = new Headers(fetchMock.mock.calls[0][1]?.headers);
    expect(headers.get("authorization")).toBeNull();
    expect(headers.get("cookie")).toBeNull();
  });

  it("forwards the method and body of a same-site POST", async () => {
    fetchMock.mockResolvedValue(json({ id: "o1" }, 201));

    const response = await proxyToBackend(
      request("/api/orders", {
        method: "POST",
        headers: {
          origin: HOST,
          "content-type": "application/json",
          cookie: `${SESSION_COOKIE}=tok`,
        },
        body: JSON.stringify({ seatIds: ["s1"] }),
      }),
    );

    expect(response.status).toBe(201);
    const init = fetchMock.mock.calls[0][1];
    expect(init?.method).toBe("POST");
    expect(new TextDecoder().decode(init?.body as ArrayBuffer)).toBe('{"seatIds":["s1"]}');
  });

  it("rejects a cross-site POST and never calls the backend", async () => {
    const response = await proxyToBackend(
      request("/api/orders", {
        method: "POST",
        headers: { origin: "https://evil.com", cookie: `${SESSION_COOKIE}=tok` },
        body: "{}",
      }),
    );

    expect(response.status).toBe(403);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("clears the cookie when the backend answers 401 to an authenticated request", async () => {
    fetchMock.mockResolvedValue(json({ message: "expired" }, 401));

    const response = await proxyToBackend(
      request("/api/users/me", { headers: { cookie: `${SESSION_COOKIE}=old` } }),
    );

    expect(response.status).toBe(401);
    expect(response.headers.get("set-cookie")).toMatch(new RegExp(`${SESSION_COOKIE}=;`));
  });

  it("keeps the cookie when the request was anonymous", async () => {
    fetchMock.mockResolvedValue(json({ message: "no token" }, 401));

    const response = await proxyToBackend(request("/api/users/me"));

    expect(response.headers.get("set-cookie")).toBeNull();
  });
});
