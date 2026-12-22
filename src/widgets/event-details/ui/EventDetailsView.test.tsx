import { configureStore } from "@reduxjs/toolkit";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { Provider } from "react-redux";
import { describe, expect, it } from "vitest";

import { baseApi } from "@/shared/api";
import { server } from "@/shared/api/mocks/server";

import { EventDetailsView } from "./EventDetailsView";

const EVENT_ID = "00000000-0000-4000-8000-000000000200";

function renderView(eventId: string = EVENT_ID) {
  const store = configureStore({
    reducer: { [baseApi.reducerPath]: baseApi.reducer },
    middleware: (getDefault) => getDefault().concat(baseApi.middleware),
  });
  return render(
    <Provider store={store}>
      <EventDetailsView eventId={eventId} />
    </Provider>,
  );
}

describe("EventDetailsView", () => {
  it("renders name, time, venue, description and price", async () => {
    renderView();

    expect(
      await screen.findByRole("heading", { level: 1, name: "Голоса города" }),
    ).toBeInTheDocument();
    expect(screen.getByText(/19:00/)).toBeInTheDocument();
    expect(screen.getByText(/Малая сцена/)).toBeInTheDocument();
    expect(screen.getByText(/Театральная постановка/)).toBeInTheDocument();
    expect(screen.getByText(/1 500/)).toBeInTheDocument();
  });

  it("renders the seats anchor section for catalog links", async () => {
    renderView();

    await screen.findByRole("heading", { level: 1 });
    expect(document.getElementById("seats")).toBeInTheDocument();
  });

  it("injects JSON-LD without raw '<' in the payload", async () => {
    renderView();

    await screen.findByRole("heading", { level: 1 });
    const script = document.querySelector("script[type='application/ld+json']");
    expect(script).toBeInTheDocument();
    expect(script!.innerHTML).not.toContain("<");
    expect(JSON.parse(script!.innerHTML).name).toBe("Голоса города");
  });

  it("shows a not-found state for an unknown event", async () => {
    renderView("00000000-0000-4000-8000-000000000999");

    expect(await screen.findByRole("heading", { name: "Показ не найден" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "На главную" })).toHaveAttribute("href", "/");
  });

  it("shows an error and loads after retry", async () => {
    server.use(
      http.get(
        "*/api/events/:eventId",
        () => HttpResponse.json({ message: "boom" }, { status: 500 }),
        {
          once: true,
        },
      ),
    );
    renderView();

    expect(await screen.findByRole("alert")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Повторить" }));

    expect(
      await screen.findByRole("heading", { level: 1, name: "Голоса города" }),
    ).toBeInTheDocument();
  });
});
