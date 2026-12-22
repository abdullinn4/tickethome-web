import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { todayIsoDate } from "@/shared/lib/date";

import { defaultFilters } from "../model/search-params";
import { SearchEventsForm } from "./SearchEventsForm";

const pushMock = vi.hoisted(() => vi.fn());

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock }),
}));

function renderForm() {
  return render(<SearchEventsForm initialValues={defaultFilters()} />);
}

describe("SearchEventsForm", () => {
  beforeEach(() => {
    pushMock.mockClear();
  });

  it("renders fields with initial values", () => {
    renderForm();

    expect(screen.getByLabelText(/бюджет/i)).toHaveValue(2000);
    expect(screen.getByLabelText(/дата/i)).toHaveValue(todayIsoDate());
  });

  it("pushes filters to the URL on submit", async () => {
    renderForm();

    await userEvent.click(screen.getByRole("button", { name: "Найти" }));

    expect(pushMock).toHaveBeenCalledTimes(1);
    const url = pushMock.mock.calls[0][0] as string;
    expect(url).toContain("budget=2000");
    expect(url).toContain("date=");
  });

  it("shows a validation error and does not navigate on empty budget", async () => {
    renderForm();

    const budget = screen.getByLabelText(/бюджет/i);
    await userEvent.clear(budget);
    await userEvent.click(screen.getByRole("button", { name: "Найти" }));

    expect(await screen.findByText("Введите сумму")).toBeInTheDocument();
    expect(pushMock).not.toHaveBeenCalled();
  });

  it("rejects a non-integer budget", async () => {
    renderForm();

    const budget = screen.getByLabelText(/бюджет/i);
    await userEvent.clear(budget);
    await userEvent.type(budget, "1500.5");
    await userEvent.click(screen.getByRole("button", { name: "Найти" }));

    expect(await screen.findByText("Сумма должна быть целым числом рублей")).toBeInTheDocument();
    expect(pushMock).not.toHaveBeenCalled();
  });

  it("the 'Сегодня' button fills today's date", async () => {
    renderForm();

    const date = screen.getByLabelText(/дата/i);
    await userEvent.clear(date);
    await userEvent.click(screen.getByRole("button", { name: "Сегодня" }));

    expect(date).toHaveValue(todayIsoDate());
  });
});
