import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { EventSummary } from "@/shared/api";

import { EventCard } from "./EventCard";

const event: EventSummary = {
  id: "evt-1",
  name: "Голоса города",
  description: "Спектакль",
  location: { id: "loc-1", name: "Малая сцена", address: "Казань, Примерная, 1" },
  startsAt: "2099-12-13T16:00:00.000Z",
  endsAt: "2099-12-13T18:00:00.000Z",
  ticketPrices: { STANDARD: 1500, PREMIUM: 3000 },
};

describe("EventCard", () => {
  it("renders name, venue, time and the lowest price", () => {
    render(<EventCard event={event} />);

    expect(screen.getByRole("heading", { name: "Голоса города" })).toBeInTheDocument();
    expect(screen.getByText("Малая сцена")).toBeInTheDocument();
    expect(screen.getByText(/19:00/)).toBeInTheDocument();
    expect(screen.getByText(/1 500/)).toBeInTheDocument();
    expect(screen.queryByText(/3 000/)).not.toBeInTheDocument();
  });

  it("links to the event page", () => {
    render(<EventCard event={event} />);

    expect(screen.getByRole("link", { name: "К оформлению" })).toHaveAttribute(
      "href",
      "/events/evt-1",
    );
    expect(screen.getByRole("link", { name: "Места рядом" })).toHaveAttribute(
      "href",
      "/events/evt-1#seats",
    );
  });

  it("renders the poster when an image is provided", () => {
    // Постер декоративный (alt=""), поэтому у него роль presentation, а не img — ищем элемент напрямую.
    const { container } = render(<EventCard event={{ ...event, image: "/poster.jpg" }} />);

    expect(container.querySelector("img")).toBeInTheDocument();
  });

  it("renders a placeholder instead of a missing poster", () => {
    const { container } = render(<EventCard event={event} />);

    expect(container.querySelector("img")).not.toBeInTheDocument();
  });

  it("hides the price when the price map is empty", () => {
    render(<EventCard event={{ ...event, ticketPrices: {} }} />);

    expect(screen.queryByText(/₽/)).not.toBeInTheDocument();
  });

  it("passes the budget on to the event page links", () => {
    render(<EventCard event={event} budgetRubles={2000} />);

    expect(screen.getByRole("link", { name: "К оформлению" })).toHaveAttribute(
      "href",
      "/events/evt-1?budget=2000",
    );
    expect(screen.getByRole("link", { name: "Места рядом" })).toHaveAttribute(
      "href",
      "/events/evt-1?budget=2000#seats",
    );
  });
});
