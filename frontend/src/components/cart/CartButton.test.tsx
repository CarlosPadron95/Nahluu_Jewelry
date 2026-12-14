import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "@/test/utils";

import CartButton from "./CartButton";

describe("CartButton", () => {
  it("con la cesta vacía no muestra numerito", () => {
    renderWithProviders(<CartButton />);

    expect(screen.getByRole("button", { name: "Cesta" })).toBeInTheDocument();
    expect(screen.queryByTestId("cart-badge")).not.toBeInTheDocument();
  });

  it("muestra cuántas piezas hay y lo dice al lector de pantalla", () => {
    renderWithProviders(<CartButton />, { cartCount: 2 });

    expect(screen.getByRole("button", { name: "Cesta, 2 piezas" })).toBeInTheDocument();
    expect(screen.getByTestId("cart-badge")).toHaveTextContent("2");
  });

  it("usa el singular con una sola pieza", () => {
    renderWithProviders(<CartButton />, { cartCount: 1 });

    expect(screen.getByRole("button", { name: "Cesta, 1 pieza" })).toBeInTheDocument();
  });

  it("con muchas piezas muestra 9+ para que el círculo no se deforme", () => {
    renderWithProviders(<CartButton />, { cartCount: 12 });

    expect(screen.getByTestId("cart-badge")).toHaveTextContent("9+");
  });

  it("al pulsarlo abre la cesta lateral (y le dice qué botón la abrió)", async () => {
    const user = userEvent.setup();
    const openCart = vi.fn();
    renderWithProviders(<CartButton />, { cart: { openCart } });

    const button = screen.getByRole("button", { name: "Cesta" });
    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(button).toHaveAttribute("aria-controls", "cesta-lateral");

    await user.click(button);

    expect(openCart).toHaveBeenCalledWith(button);
  });

  it("dice si la cesta lateral está abierta", () => {
    renderWithProviders(<CartButton />, { cart: { isOpen: true } });

    expect(screen.getByRole("button", { name: "Cesta" })).toHaveAttribute("aria-expanded", "true");
  });

  it("en inglés", () => {
    renderWithProviders(<CartButton />, { locale: "en", cartCount: 3 });

    expect(screen.getByRole("button", { name: "Bag, 3 pieces" })).toBeInTheDocument();
  });
});
