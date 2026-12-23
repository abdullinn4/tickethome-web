import { configureStore } from "@reduxjs/toolkit";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { Provider } from "react-redux";
import { describe, expect, it } from "vitest";

import { baseApi } from "@/shared/api";
import { setScenario } from "@/shared/api/mocks";
import { server } from "@/shared/api/mocks/server";

import { EventsCatalog } from "./EventsCatalog";

function renderCatalog() {
  const store = configureStore({
    reducer: { [baseApi.reducerPath]: baseApi.reducer },
    middleware: (getDefault) => getDefault().concat(baseApi.middleware),
  });
  return render(
    <Provider store={store}>
      <EventsCatalog />
    </Provider>,
  );
}

describe("EventsCatalog", () => {
  it("shows a loading skeleton first", () => {
    renderCatalog();

    expect(screen.getByRole("status", { name: "Загрузка" })).toBeInTheDocument();
  });

  it("renders a card for every event", async () => {
    renderCatalog();

    expect(await screen.findByRole("heading", { name: "Голоса города" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Синий час" })).toBeInTheDocument();
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
  });

  it("shows the empty state with a hint to change date or budget", async () => {
    setScenario("empty");
    renderCatalog();

    expect(await screen.findByRole("heading", { name: "Ничего не найдено" })).toBeInTheDocument();
    expect(screen.getByText(/другую дату или увеличить бюджет/)).toBeInTheDocument();
    expect(screen.queryByRole("list")).not.toBeInTheDocument();
  });

  it("shows an error and loads the list after retry", async () => {
    server.use(
      http.get("*/api/events", () => HttpResponse.json({ message: "boom" }, { status: 500 }), {
        once: true,
      }),
    );
    renderCatalog();

    expect(await screen.findByRole("alert")).toHaveTextContent("Не удалось загрузить данные");
    await userEvent.click(screen.getByRole("button", { name: "Повторить" }));

    expect(await screen.findByRole("heading", { name: "Голоса города" })).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
