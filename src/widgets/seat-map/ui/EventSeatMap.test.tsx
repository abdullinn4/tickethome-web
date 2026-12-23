import { configureStore } from "@reduxjs/toolkit";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { Provider } from "react-redux";
import { describe, expect, it } from "vitest";

import { baseApi } from "@/shared/api";
import { server } from "@/shared/api/mocks/server";

import { EventSeatMap } from "./EventSeatMap";

const EVENT_ID = "00000000-0000-4000-8000-000000000200";

function renderMap(
  props: { budgetRubles?: number; recommendedSeatId?: string; recommendedReason?: string } = {},
) {
  const store = configureStore({
    reducer: { [baseApi.reducerPath]: baseApi.reducer },
    middleware: (getDefault) => getDefault().concat(baseApi.middleware),
  });
  return render(
    <Provider store={store}>
      <EventSeatMap eventId={EVENT_ID} {...props} />
    </Provider>,
  );
}

const seat = (name: RegExp) => screen.findByRole("button", { name });

describe("EventSeatMap", () => {
  it("shows a skeleton first, then the schema from the event and hall data", async () => {
    renderMap();

    expect(screen.getByRole("status", { name: "Загрузка" })).toBeInTheDocument();
    expect(await seat(/^Ряд 6, место 12, 1\s500\s₽, свободно$/)).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: /^Ряд \d, место \d+/ })).toHaveLength(36);
  });

  it("marks seats by the budget: 2 000 ₽ fits 1 500 ₽ seats, not the 2 050 ₽ row", async () => {
    renderMap({ budgetRubles: 2000 });

    expect(await seat(/^Ряд 6, место 12, 1\s500\s₽, свободно$/)).toBeInTheDocument();
    expect(await seat(/^Ряд 5, место 12, 2\s050\s₽, дороже бюджета$/)).toBeInTheDocument();
    expect(screen.getByText(/Ваш бюджет: до 2\s000\s₽/)).toBeInTheDocument();
  });

  it("treats every free seat as in budget when no budget is known", async () => {
    renderMap();

    expect(await seat(/^Ряд 5, место 12, 2\s050\s₽, свободно$/)).toBeInTheDocument();
    expect(screen.queryByText(/Ваш бюджет/)).not.toBeInTheDocument();
  });

  it("keeps sold seats unavailable", async () => {
    renderMap();

    expect(await seat(/^Ряд 8, место 12,.*недоступно$/)).toHaveAttribute("aria-disabled", "true");
  });

  it("selects and deselects seats and counts them", async () => {
    renderMap();
    expect(await screen.findByText("Места пока не выбраны")).toBeInTheDocument();

    await userEvent.click(await seat(/^Ряд 6, место 12,/));
    await userEvent.click(await seat(/^Ряд 6, место 13,/));
    expect(screen.getByText("Выбрано мест: 2")).toBeInTheDocument();
    expect(await seat(/^Ряд 6, место 12,.*выбрано$/)).toHaveAttribute("aria-pressed", "true");

    await userEvent.click(await seat(/^Ряд 6, место 12,/));
    expect(screen.getByText("Выбрано мест: 1")).toBeInTheDocument();
  });

  it("cannot select a sold seat", async () => {
    renderMap();

    await userEvent.click(await seat(/^Ряд 8, место 12,/));

    expect(screen.getByText("Места пока не выбраны")).toBeInTheDocument();
  });

  it("links the selected seats to the checkout page", async () => {
    renderMap();
    expect(screen.queryByRole("link", { name: "К оформлению" })).not.toBeInTheDocument();

    await userEvent.click(await seat(/^Ряд 6, место 12,/));
    await userEvent.click(await seat(/^Ряд 6, место 13,/));

    const checkout = screen.getByRole("link", { name: "К оформлению" });
    const href = checkout.getAttribute("href") ?? "";
    expect(href).toContain("/checkout?seats=");
    expect(href).toContain("00000000-0000-4000-8000-000000001013");
    expect(href).toContain("00000000-0000-4000-8000-000000001014");
  });

  it("shows the server recommendation with its reason and price", async () => {
    renderMap({
      budgetRubles: 2000,
      recommendedSeatId: "00000000-0000-4000-8000-000000001013",
      recommendedReason: "в центре ряда",
    });

    const panel = await screen.findByRole("region", { name: "Рекомендуемое место" });
    expect(panel).toHaveTextContent("Ряд 6, место 12 — в центре ряда");
    expect(panel).toHaveTextContent(/1 500 ₽/);
    expect(await seat(/^Ряд 6, место 12,.*рекомендуем$/)).toBeInTheDocument();
  });

  it("does not recommend a sold seat even if the server points at it", async () => {
    // Ряд 8, место 12 в моках занято (RESERVED) — панель не должна появиться.
    renderMap({
      recommendedSeatId: "00000000-0000-4000-8000-000000001031",
      recommendedReason: "в центре ряда",
    });

    expect(await seat(/^Ряд 6, место 12,/)).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Рекомендуемое место" })).not.toBeInTheDocument();
  });

  it("shows an error and loads the schema after retry", async () => {
    server.use(
      http.get("*/api/locations", () => HttpResponse.json({ message: "boom" }, { status: 500 }), {
        once: true,
      }),
    );
    renderMap();

    expect(await screen.findByRole("alert")).toHaveTextContent("Не удалось загрузить схему зала");
    await userEvent.click(screen.getByRole("button", { name: "Повторить" }));

    expect(await seat(/^Ряд 6, место 12,/)).toBeInTheDocument();
  });
});
