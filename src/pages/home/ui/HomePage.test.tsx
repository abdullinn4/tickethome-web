import { configureStore } from "@reduxjs/toolkit";
import { render, screen } from "@testing-library/react";
import { Provider } from "react-redux";
import { describe, expect, it, vi } from "vitest";

import { baseApi } from "@/shared/api";

import { HomePage } from "./HomePage";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
}));

async function renderHome(searchParams: Record<string, string | string[] | undefined> = {}) {
  const store = configureStore({
    reducer: { [baseApi.reducerPath]: baseApi.reducer },
    middleware: (getDefault) => getDefault().concat(baseApi.middleware),
  });
  const page = await HomePage({ searchParams: Promise.resolve(searchParams) });
  return render(<Provider store={store}>{page}</Provider>);
}

describe("HomePage", () => {
  it("renders the main heading, the form and the catalog", async () => {
    await renderHome();

    expect(screen.getByRole("heading", { level: 1, name: "Куда пойти?" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Найти" })).toBeInTheDocument();
    expect(await screen.findByRole("heading", { name: "Голоса города" })).toBeInTheDocument();
  });

  it("fills the form from the URL search params", async () => {
    await renderHome({ budget: "1500" });

    expect(screen.getByLabelText(/бюджет/i)).toHaveValue(1500);
  });

  it("falls back to defaults when the URL params are broken", async () => {
    await renderHome({ budget: ["abc", "5"] });

    expect(screen.getByLabelText(/бюджет/i)).toHaveValue(2000);
  });
});
