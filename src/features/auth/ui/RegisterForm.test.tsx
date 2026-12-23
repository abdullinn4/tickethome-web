import { render, screen, waitFor } from "@testing-library/react";
import { delay } from "msw";
import userEvent from "@testing-library/user-event";
import { configureStore } from "@reduxjs/toolkit";
import { Provider } from "react-redux";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { http, HttpResponse } from "msw";

import { baseApi } from "@/shared/api";
import { server } from "@/shared/api/mocks/server";

import { RegisterForm } from "./RegisterForm";

const pushMock = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock }),
}));

function renderForm(returnTo = "/") {
  const store = configureStore({
    reducer: { [baseApi.reducerPath]: baseApi.reducer },
    middleware: (getDefault) => getDefault().concat(baseApi.middleware),
  });
  return render(
    <Provider store={store}>
      <RegisterForm returnTo={returnTo} />
    </Provider>,
  );
}

async function fillAndSubmit(email: string, password: string, confirm = password) {
  await userEvent.type(screen.getByLabelText("Почта"), email);
  await userEvent.type(screen.getByLabelText("Пароль"), password);
  if (confirm) await userEvent.type(screen.getByLabelText("Пароль ещё раз"), confirm);
  await userEvent.click(screen.getByRole("button", { name: "Зарегистрироваться" }));
}

// В моках buyer@test.ru уже существует, поэтому регистрация на него даёт 409.
describe("RegisterForm", () => {
  beforeEach(() => pushMock.mockClear());

  it("registers a new purchaser and redirects to returnTo without a separate login", async () => {
    renderForm("/events/00000000-0000-4000-8000-000000000200");

    await fillAndSubmit("newbuyer@test.ru", "12345678");

    expect(pushMock).toHaveBeenCalledExactlyOnceWith(
      "/events/00000000-0000-4000-8000-000000000200",
    );
  });

  it("shows a clear error when the email is already taken", async () => {
    renderForm();

    await fillAndSubmit("buyer@test.ru", "12345678");

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Эта почта уже зарегистрирована.",
    );
    expect(pushMock).not.toHaveBeenCalled();
  });

  it("does not send a request when passwords do not match", async () => {
    renderForm();

    await fillAndSubmit("newbuyer@test.ru", "12345678", "87654321");

    expect(await screen.findByText("Пароли не совпадают")).toBeInTheDocument();
    expect(pushMock).not.toHaveBeenCalled();
  });

  it("does not send a request when the password is too short", async () => {
    renderForm();

    await fillAndSubmit("newbuyer@test.ru", "1234567");

    expect(
      await screen.findByText("Придумайте пароль не короче 8 символов"),
    ).toBeInTheDocument();
    expect(pushMock).not.toHaveBeenCalled();
  });

  it("blocks the submit button while the request is in flight", async () => {
    // Медленный ответ: без него мок успевает вернуться до проверки состояния кнопки.
    server.use(
      http.post("*/api/auth/register", async () => {
        await delay(300);
        return HttpResponse.json({ accessToken: "test-token" });
      }),
    );
    renderForm();

    await userEvent.type(screen.getByLabelText("Почта"), "newbuyer@test.ru");
    await userEvent.type(screen.getByLabelText("Пароль"), "12345678");
    await userEvent.type(screen.getByLabelText("Пароль ещё раз"), "12345678");
    await userEvent.click(screen.getByRole("button", { name: "Зарегистрироваться" }));

    expect(screen.getByRole("button", { name: "Зарегистрироваться" })).toBeDisabled();
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Зарегистрироваться" })).toBeEnabled(),
    );
  });
});
