import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { SeatView } from "@/entities/seat";

import { RecommendationPanel } from "./RecommendationPanel";

const seat: SeatView & { priceRubles: number } = {
  id: "00000000-0000-4000-8000-000000001013",
  row: 6,
  number: 12,
  category: "STANDARD",
  state: "recommended",
  priceRubles: 1500,
  coordinates: [
    { x: 0, y: 0 },
    { x: 10, y: 0 },
    { x: 10, y: 10 },
    { x: 0, y: 10 },
  ],
} as const;

describe("RecommendationPanel", () => {
  it("shows the row, seat number, reason and full price", () => {
    render(
      <RecommendationPanel seat={seat} reason="в центре ряда" checkoutHref="/checkout?seats=x" />,
    );

    expect(screen.getByText(/Ряд 6, место 12 — в центре ряда/)).toBeInTheDocument();
    expect(screen.getByText(/1 500 ₽/)).toBeInTheDocument();
  });

  it("links the checkout button to the given href", () => {
    render(
      <RecommendationPanel
        seat={seat}
        reason="в центре ряда"
        checkoutHref="/login?returnTo=%2Fx"
      />,
    );

    const button = screen.getByRole("link", { name: "К оформлению" });
    expect(button).toHaveAttribute("href", "/login?returnTo=%2Fx");
  });
});
