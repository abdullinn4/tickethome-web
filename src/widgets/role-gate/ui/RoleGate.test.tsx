import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { CurrentUser } from "@/shared/api/server";

import { RoleGate } from "./RoleGate";

const getCurrentUser = vi.fn();

vi.mock("@/shared/api/server", () => ({ getCurrentUser: () => getCurrentUser() }));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`NEXT_REDIRECT:${url}`);
  },
}));

const user = (role: CurrentUser["role"], blocked = false): CurrentUser => ({
  id: "1",
  email: "a@b.c",
  role,
  blocked,
});

async function renderGate(roles: CurrentUser["role"][]) {
  render(await RoleGate({ roles, children: <p>Кабинет</p> }));
}

beforeEach(() => {
  getCurrentUser.mockReset();
});

describe("RoleGate", () => {
  it("shows the content to a matching role", async () => {
    getCurrentUser.mockResolvedValue(user("ORGANIZER"));

    await renderGate(["ORGANIZER"]);

    expect(screen.getByText("Кабинет")).toBeInTheDocument();
  });

  it("shows 'no access' to a purchaser opening the organizer area", async () => {
    getCurrentUser.mockResolvedValue(user("PURCHASER"));

    await renderGate(["ORGANIZER"]);

    expect(screen.getByRole("heading", { name: "Нет доступа" })).toBeInTheDocument();
    expect(screen.queryByText("Кабинет")).not.toBeInTheDocument();
  });

  it("shows 'no access' to a blocked user even with the right role", async () => {
    getCurrentUser.mockResolvedValue(user("ADMIN", true));

    await renderGate(["ADMIN"]);

    expect(screen.getByRole("heading", { name: "Нет доступа" })).toBeInTheDocument();
  });

  it("sends a guest (or an expired session) to login", async () => {
    getCurrentUser.mockResolvedValue(null);

    await expect(renderGate(["ADMIN"])).rejects.toThrow("NEXT_REDIRECT:/login");
  });
});
