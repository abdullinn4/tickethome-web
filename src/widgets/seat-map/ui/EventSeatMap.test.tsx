import { configureStore } from "@reduxjs/toolkit";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { Provider } from "react-redux";
import { describe, expect, it, vi } from "vitest";

import { baseApi } from "@/shared/api";
import { server } from "@/shared/api/mocks/server";

import { EventSeatMap } from "./EventSeatMap";

const EVENT_ID = "00000000-0000-4000-8000-000000000200";

function renderMap(
  props: {
    budgetRubles?: number;
    recommendedSeatId?: string;
    recommendedReason?: string;
    fetchNearbySeatIds?: (seatId: string) => Promise<string[]>;
  } = {},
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

  describe("nearby seats", () => {
    // Мок-зал: ряд 6 места 12 и 13 свободны, ряд 7 место 12 свободно, ряд 5 — PREMIUM 2 050 ₽.
    const SEAT_6_12 = "00000000-0000-4000-8000-000000001013";
    const SEAT_6_13 = "00000000-0000-4000-8000-000000001014";
    const SEAT_7_12 = "00000000-0000-4000-8000-000000001022";
    const SEAT_5_12 = "00000000-0000-4000-8000-000000001004";
    const SEAT_8_12 = "00000000-0000-4000-8000-000000001031";

    it("hides the button when there is no nearby source in the contract", async () => {
      renderMap();
      await userEvent.click(await seat(/^Ряд 6, место 12,/));

      expect(screen.queryByRole("button", { name: "Показать рядом" })).not.toBeInTheDocument();
    });

    it("needs exactly one selected seat as the source", async () => {
      renderMap({ fetchNearbySeatIds: async () => [] });
      expect(screen.queryByRole("button", { name: "Показать рядом" })).not.toBeInTheDocument();

      await userEvent.click(await seat(/^Ряд 6, место 12,/));
      expect(screen.getByRole("button", { name: "Показать рядом" })).toBeInTheDocument();

      await userEvent.click(await seat(/^Ряд 6, место 13,/));
      expect(screen.queryByRole("button", { name: "Показать рядом" })).not.toBeInTheDocument();
    });

    it("lists neighbours in the server order with full prices (AC-03)", async () => {
      const fetchNearbySeatIds = vi.fn(async () => [SEAT_6_13, SEAT_7_12]);
      renderMap({ budgetRubles: 2000, fetchNearbySeatIds });

      await userEvent.click(await seat(/^Ряд 6, место 12,/));
      await userEvent.click(screen.getByRole("button", { name: "Показать рядом" }));

      expect(fetchNearbySeatIds).toHaveBeenCalledWith(SEAT_6_12);
      const items = await within(
        await screen.findByRole("region", { name: "Места рядом" }),
      ).findAllByRole("listitem");
      expect(items).toHaveLength(2);
      expect(items[0]).toHaveTextContent(/Ряд 6, место 13.*1\s500\s₽/);
      expect(items[1]).toHaveTextContent(/Ряд 7, место 12.*1\s500\s₽/);
    });

    it("drops sold, over-budget and the source seat from the server answer", async () => {
      renderMap({
        budgetRubles: 2000,
        fetchNearbySeatIds: async () => [SEAT_6_12, SEAT_8_12, SEAT_5_12, SEAT_6_13],
      });

      await userEvent.click(await seat(/^Ряд 6, место 12,/));
      await userEvent.click(screen.getByRole("button", { name: "Показать рядом" }));

      const items = await within(
        await screen.findByRole("region", { name: "Места рядом" }),
      ).findAllByRole("listitem");
      expect(items).toHaveLength(1);
      expect(items[0]).toHaveTextContent("Ряд 6, место 13");
    });

    it("offers to go back to all seats when there are no neighbours (AC-04)", async () => {
      renderMap({ fetchNearbySeatIds: async () => [] });

      await userEvent.click(await seat(/^Ряд 6, место 12,/));
      await userEvent.click(screen.getByRole("button", { name: "Показать рядом" }));

      expect(await screen.findByText("Рядом нет подходящих мест")).toBeInTheDocument();
      await userEvent.click(screen.getByRole("button", { name: "Показать все места" }));
      expect(screen.queryByRole("region", { name: "Места рядом" })).not.toBeInTheDocument();
      expect(screen.getAllByRole("button", { name: /^Ряд \d, место \d+/ })).toHaveLength(36);
    });

    it("shows an error and can retry", async () => {
      const fetchNearbySeatIds = vi
        .fn<(id: string) => Promise<string[]>>()
        .mockRejectedValueOnce(new Error("boom"))
        .mockResolvedValueOnce([SEAT_6_13]);
      renderMap({ fetchNearbySeatIds });

      await userEvent.click(await seat(/^Ряд 6, место 12,/));
      await userEvent.click(screen.getByRole("button", { name: "Показать рядом" }));
      expect(await screen.findByRole("alert")).toHaveTextContent("Не удалось найти места рядом");

      await userEvent.click(screen.getByRole("button", { name: "Повторить" }));
      expect(await screen.findByText(/Ряд 6, место 13/)).toBeInTheDocument();
    });

    it("selects a neighbour and closes the list", async () => {
      renderMap({ fetchNearbySeatIds: async () => [SEAT_6_13] });

      await userEvent.click(await seat(/^Ряд 6, место 12,/));
      await userEvent.click(screen.getByRole("button", { name: "Показать рядом" }));
      await userEvent.click(await screen.findByRole("button", { name: "Выбрать ряд 6, место 13" }));

      expect(screen.queryByRole("region", { name: "Места рядом" })).not.toBeInTheDocument();
      expect(screen.getByText("Выбрано мест: 2")).toBeInTheDocument();
    });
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
