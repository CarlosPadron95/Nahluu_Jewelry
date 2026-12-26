import { act, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "@/test/utils";

import ProductPurchase from "./ProductPurchase";

function renderPurchase(
  fields: Partial<{ isSoldOut: boolean; isLowStock: boolean }> = {},
  addItem = vi.fn(),
) {
  renderWithProviders(
    <ProductPurchase
      slug="collar-marea"
      name="Collar Marea"
      price="45,50 €"
      isSoldOut={false}
      isLowStock={false}
      {...fields}
    />,
    { addItem },
  );
  return addItem;
}

/** El botón grande (la barra fija del móvil tiene otro igual, dentro de su región). */
function mainButton(name: string | RegExp) {
  return screen
    .getAllByRole("button", { name })
    .find((button) => !button.closest("[role=region]"))!;
}

describe("ProductPurchase", () => {
  it("al añadir, abre la cesta lateral (y el foco volverá al botón al cerrarla)", async () => {
    const user = userEvent.setup();
    const openCart = vi.fn();
    renderWithProviders(
      <ProductPurchase
        slug="collar-marea"
        name="Collar Marea"
        price="45,50 €"
        isSoldOut={false}
        isLowStock={false}
      />,
      { cart: { openCart } },
    );

    await user.click(mainButton("Añadir al carrito"));

    expect(openCart).toHaveBeenCalledWith(mainButton("Añadida"));
  });

  it("empieza con 1 unidad y no deja bajar de 1", () => {
    renderPurchase();

    expect(screen.getByRole("group", { name: "Cantidad" })).toHaveTextContent("1");
    expect(screen.getByRole("button", { name: "Quitar una unidad" })).toBeDisabled();
  });

  it("con + y − cambia la cantidad, y no pasa de 10", async () => {
    const user = userEvent.setup();
    renderPurchase();
    const plus = screen.getByRole("button", { name: "Añadir una unidad" });

    await user.click(plus);
    await user.click(plus);
    await user.click(screen.getByRole("button", { name: "Quitar una unidad" }));
    expect(screen.getByRole("group", { name: "Cantidad" })).toHaveTextContent("2");

    for (let i = 0; i < 12; i++) {
      await user.click(plus);
    }
    expect(screen.getByRole("group", { name: "Cantidad" })).toHaveTextContent("10");
    expect(plus).toBeDisabled();
  });

  it("«Añadir al carrito» mete la cantidad elegida en la cesta y lo confirma", async () => {
    const user = userEvent.setup();
    const addItem = renderPurchase();

    await user.click(screen.getByRole("button", { name: "Añadir una unidad" }));
    await user.click(mainButton("Añadir al carrito"));

    expect(addItem).toHaveBeenCalledWith("collar-marea", 2);
    expect(mainButton("Añadida")).toBeInTheDocument();
    expect(
      screen.getByText("Se han añadido 2 unidades de «Collar Marea» a la cesta"),
    ).toBeInTheDocument();
  });

  it("con una sola unidad, el aviso habla en singular", async () => {
    const user = userEvent.setup();
    renderPurchase();

    await user.click(mainButton("Añadir al carrito"));

    expect(screen.getByText("«Collar Marea» se ha añadido a la cesta")).toBeInTheDocument();
  });

  describe("pasados 2 segundos", () => {
    beforeEach(() => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
    });
    afterEach(() => {
      vi.useRealTimers();
    });

    it("el botón vuelve a decir «Añadir al carrito»", async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      renderPurchase();

      await user.click(mainButton("Añadir al carrito"));
      act(() => {
        vi.advanceTimersByTime(2000);
      });

      expect(mainButton("Añadir al carrito")).toBeInTheDocument();
    });
  });

  it("con pocas unidades, avisa de «Últimas unidades»", () => {
    renderPurchase({ isLowStock: true });

    expect(screen.getByText("Últimas unidades")).toBeInTheDocument();
  });

  it("si está agotada: sin cantidad, botón desactivado y sin barra fija", () => {
    renderPurchase({ isSoldOut: true, isLowStock: true });

    expect(screen.queryByRole("group", { name: "Cantidad" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Agotado" })).toBeDisabled();
    expect(screen.getByText("Esta pieza está agotada por ahora.")).toBeInTheDocument();
    expect(screen.queryByText("Últimas unidades")).not.toBeInTheDocument();
    expect(screen.queryByRole("region")).not.toBeInTheDocument();
  });

  it("mientras la ficha está en pantalla, deja sitio a la barra fija (y al salir lo quita)", () => {
    const { unmount } = renderWithProviders(
      <ProductPurchase
        slug="collar-marea"
        name="Collar Marea"
        price="45,50 €"
        isSoldOut={false}
        isLowStock={false}
      />,
    );

    expect(document.body).toHaveAttribute("data-barra-compra");

    // Al salir de la ficha (o cuando Next.js la esconde) la marca desaparece
    unmount();
    expect(document.body).not.toHaveAttribute("data-barra-compra");
  });

  it("agotada: sin barra fija, no hace falta dejarle sitio", () => {
    renderPurchase({ isSoldOut: true });

    expect(document.body).not.toHaveAttribute("data-barra-compra");
  });

  it("la barra fija del móvil enseña el precio y también añade", async () => {
    const user = userEvent.setup();
    const addItem = renderPurchase();

    // La barra empieza escondida (inert); en el navegador aparece al bajar
    const bar = screen.getByRole("region", { name: "Comprar Collar Marea" });
    expect(bar).toHaveAttribute("inert");
    expect(within(bar).getByText("45,50 €")).toBeInTheDocument();

    // En los tests no hay pantalla: pulsamos el botón de la barra directamente
    bar.removeAttribute("inert");
    await user.click(within(bar).getByRole("button", { name: "Añadir al carrito" }));
    expect(addItem).toHaveBeenCalledWith("collar-marea", 1);
  });
});
