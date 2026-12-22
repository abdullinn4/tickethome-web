import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { ConfirmDialog } from "./ConfirmDialog";
import { EmptyState } from "./EmptyState";
import { ErrorState } from "./ErrorState";
import { LoadingButton } from "./LoadingButton";
import { NotificationsProvider, useNotify } from "./notifications";
import { ListSkeleton } from "./Skeletons";

describe("LoadingButton", () => {
  it("blocks repeated clicks while loading", async () => {
    const onClick = vi.fn();
    render(
      <LoadingButton loading onClick={onClick}>
        Оплатить
      </LoadingButton>,
    );

    const button = screen.getByRole("button", { name: "Оплатить" });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute("aria-busy", "true");
    await userEvent.setup({ pointerEventsCheck: 0 }).click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  it("is clickable when not loading", async () => {
    const onClick = vi.fn();
    render(<LoadingButton onClick={onClick}>Оплатить</LoadingButton>);

    await userEvent.click(screen.getByRole("button", { name: "Оплатить" }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});

describe("ErrorState", () => {
  it("shows the message as an alert and retries on click", async () => {
    const onRetry = vi.fn();
    render(<ErrorState error={{ message: "Сервер недоступен" }} onRetry={onRetry} />);

    expect(screen.getByRole("alert")).toHaveTextContent("Сервер недоступен");
    await userEvent.click(screen.getByRole("button", { name: "Повторить" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("has no retry button without a handler", () => {
    render(<ErrorState />);

    expect(screen.queryByRole("button", { name: "Повторить" })).not.toBeInTheDocument();
  });
});

describe("EmptyState", () => {
  it("renders title, description and action", () => {
    render(
      <EmptyState
        title="Ничего не найдено"
        description="Смените дату"
        action={<button>Сбросить</button>}
      />,
    );

    expect(screen.getByRole("heading", { name: "Ничего не найдено" })).toBeInTheDocument();
    expect(screen.getByText("Смените дату")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Сбросить" })).toBeInTheDocument();
  });
});

describe("ListSkeleton", () => {
  it("is announced as loading status", () => {
    render(<ListSkeleton />);

    expect(screen.getByRole("status", { name: "Загрузка" })).toBeInTheDocument();
  });
});

describe("ConfirmDialog", () => {
  it("confirms and cancels", async () => {
    const onConfirm = vi.fn();
    const onClose = vi.fn();
    render(<ConfirmDialog open title="Удалить?" onConfirm={onConfirm} onClose={onClose} />);

    expect(screen.getByRole("dialog", { name: "Удалить?" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Подтвердить" }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    await userEvent.click(screen.getByRole("button", { name: "Отмена" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

describe("notifications", () => {
  function Trigger() {
    const notify = useNotify();
    return <button onClick={() => notify.error("Не получилось")}>Показать</button>;
  }

  it("shows a message from useNotify", async () => {
    render(
      <NotificationsProvider>
        <Trigger />
      </NotificationsProvider>,
    );

    await userEvent.click(screen.getByRole("button", { name: "Показать" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Не получилось");
  });

  it("throws without the provider", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<Trigger />)).toThrow(/NotificationsProvider/);
    spy.mockRestore();
  });
});
