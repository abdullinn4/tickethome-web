import { configureStore } from "@reduxjs/toolkit";
import { render, screen } from "@testing-library/react";
import { Provider } from "react-redux";
import { describe, expect, it } from "vitest";

import { sessionReducer, sessionStarted } from "@/entities/user";

import { Header } from "./Header";

function renderHeader(authenticated = false) {
  const store = configureStore({ reducer: { session: sessionReducer } });
  if (authenticated) {
    store.dispatch(sessionStarted({ role: "PURCHASER" }));
  }
  return render(
    <Provider store={store}>
      <Header />
    </Provider>,
  );
}

describe("Header", () => {
  it("links the logo to the home page", () => {
    renderHeader();

    expect(screen.getByRole("link", { name: "Тикетхом" })).toHaveAttribute("href", "/");
  });

  it("shows tickets and login links for a guest", () => {
    renderHeader();

    expect(screen.getByRole("link", { name: "Билеты" })).toHaveAttribute("href", "/tickets");
    expect(screen.getByRole("link", { name: "Войти" })).toHaveAttribute("href", "/login");
  });

  it("shows the profile link instead of login when authenticated", () => {
    renderHeader(true);

    expect(screen.getByRole("link", { name: "Профиль" })).toHaveAttribute("href", "/profile");
    expect(screen.queryByRole("link", { name: "Войти" })).not.toBeInTheDocument();
  });
});
