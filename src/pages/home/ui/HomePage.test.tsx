import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { HomePage } from "./HomePage";

describe("HomePage", () => {
  it("renders the main heading", () => {
    render(<HomePage />);

    expect(screen.getByRole("heading", { level: 1, name: "Тикетхом" })).toBeInTheDocument();
  });

  it("renders the primary action button", () => {
    render(<HomePage />);

    expect(screen.getByRole("button", { name: "Подобрать место" })).toBeInTheDocument();
  });
});
