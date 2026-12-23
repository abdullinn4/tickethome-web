import { render, screen, waitFor } from "@testing-library/react";
import { delay } from "msw";
import userEvent from "@testing-library/user-event";
import { configureStore } from "@reduxjs/toolkit";
import { Provider } from "react-redux";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { http, HttpResponse } from "msw";

import { baseApi } from "@/shared/api";
import { server } from "@/shared/api/mocks/server";

import { LoginForm } from "./LoginForm";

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
      <LoginForm returnTo={returnTo} />
    </Provider>,
  );
}

async function fillAndSubmit(email: string, password: string) {
  await userEvent.type(screen.getByLabelText("Почта"), email);
  if (password) await userEvent.type(screen.getByLabelText("Пароль"), password);
  await userEvent.click(screen.getByRole("button", { name: "Войти" }));
}

// В моках существует buyer@test.ru; пароль "wrong" всегда даёт 401.
describe("LoginForm", () => {
  beforeEach(() => pushMock.mockClear());

  it("redirects to returnTo after a successful login", async () => {
    renderForm("/checkout?seats=1");

    await fillAndSubmit("buyer@test.ru", "password123");

    expect(await screen.findByRole("button", { name: "Войти" })).toBeEnabled();
    expect(pushMock).toHaveBeenCalledExactlyOnceWith("/checkout?seats=1");
  });

  it("shows a clear error on wrong credentials and does not redirect", async () => {
    renderForm();

    await fillAndSubmit("buyer@test.ru", "wrong");

    expect(await screen.findByRole("alert")).toHaveTextContent("Неверная почта или пароль.");
    expect(pushMock).not.toHaveBeenCalled();
  });

  it("shows a different error for a blocked account", async () => {
    renderForm();

    // blocked@test.ru в моках заблокирован (db.users).
    await fillAndSubmit("blocked@test.ru", "password123");

    expect(await screen.findByRole("alert")).toHaveTextContent("Учётная запись заблокирована.");
  });

  it("blocks the submit button while the request is in flight (double-submit protection)", async () => {
    // Медленный ответ: без него мок успевает вернуться до проверки состояния кнопки.
    server.use(
      http.post("*/api/auth/login", async () => {
        await delay(300);
        return HttpResponse.json({ accessToken: "test-token" });
      }),
    );
    renderForm();

    await userEvent.type(screen.getByLabelText("Почта"), "buyer@test.ru");
    await userEvent.type(screen.getByLabelText("Пароль"), "password123");
    await userEvent.click(screen.getByRole("button", { name: "Войти" }));

    // Промис мутации ещё не разрешён: кнопка должна быть недоступна.
    expect(screen.getByRole("button", { name: "Войти" })).toBeDisabled();
    // findBy ждёт только появления элемента, поэтому состояние проверяем через waitFor:
    // иначе можно проверить кнопку до того, как мутация завершилась.
    await waitFor(() => expect(screen.getByRole("button", { name: "Войти" })).toBeEnabled());
  });

  it("does not send a request when the email is invalid", async () => {
    renderForm();

    await fillAndSubmit("not-an-email", "password123");

    expect(await screen.findByText("Похоже, в почте опечатка")).toBeInTheDocument();
    expect(pushMock).not.toHaveBeenCalled();
  });

  it("does not send a request when the password is empty", async () => {
    renderForm();

    await fillAndSubmit("buyer@test.ru", "");

    expect(await screen.findByText("Введите пароль")).toBeInTheDocument();
    expect(pushMock).not.toHaveBeenCalled();
  });
});
