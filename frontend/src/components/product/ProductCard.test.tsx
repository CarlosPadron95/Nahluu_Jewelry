import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NextIntlClientProvider } from "next-intl";
import type { ImgHTMLAttributes } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import CartButton from "@/components/cart/CartButton";
import { CartProvider } from "@/components/cart/cart-context";
import { clearCart } from "@/lib/cart-store";
import type { ProductCard as ProductCardData } from "@/lib/types";
import es from "@/messages/es.json";
import { renderWithProviders } from "@/test/utils";

import ProductCard from "./ProductCard";

vi.mock("@/i18n/navigation", () => import("@/test/mock-navigation"));
// En los tests, la foto de Next.js es un <img> normal (solo con lo que comprobamos)
vi.mock("next/image", () => ({
  default: ({ src, alt, className }: ImgHTMLAttributes<HTMLImageElement>) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt ?? ""} className={className} />
  ),
}));

function makeProduct(fields: Partial<ProductCardData> = {}): ProductCardData {
  return {
    slug: "collar-marea",
    name: "Collar Marea",
    price_cents: 3900,
    currency: "EUR",
    category: { slug: "collares", name: "Collares" },
    collection: null,
    image: { url: "https://example.com/collar.webp", width: 900, height: 1200, alt: "" },
    hover_image: null,
    is_new: false,
    is_low_stock: false,
    is_sold_out: false,
    ...fields,
  };
}

// Intl separa el número y el € con un espacio especial; lo pasamos a uno normal
const normal = (text: string | null) => (text ?? "").replace(/\s/g, " ");

describe("ProductCard", () => {
  it("muestra nombre (con enlace a la ficha), precio y foto", () => {
    renderWithProviders(<ProductCard product={makeProduct()} />);

    expect(screen.getByRole("heading", { name: "Collar Marea" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Collar Marea" })).toHaveAttribute(
      "href",
      "/producto/collar-marea",
    );
    expect(normal(screen.getByText(/39/).textContent)).toBe("39 €");
    // Sin texto alternativo propio, la foto usa el nombre de la pieza
    expect(screen.getByAltText("Collar Marea")).toBeInTheDocument();
  });

  it("solo hay un enlace a la ficha para el tabulador (el de la foto se salta)", () => {
    const { container } = renderWithProviders(<ProductCard product={makeProduct()} />);

    const links = container.querySelectorAll('a[href="/producto/collar-marea"]');
    expect(links).toHaveLength(2);
    expect(links[0]).toHaveAttribute("tabindex", "-1");
    expect(links[0]).toHaveAttribute("aria-hidden", "true");
  });

  it.each([
    [{ is_new: true }, "Nuevo"],
    [{ is_new: true, is_low_stock: true }, "Últimas unidades"],
    [{ is_new: true, is_low_stock: true, is_sold_out: true }, "Agotado"],
  ])("con %o la etiqueta es «%s» (solo una)", (fields, label) => {
    const { container } = renderWithProviders(<ProductCard product={makeProduct(fields)} />);

    expect(container.querySelectorAll("[data-label]")).toHaveLength(1);
    expect(container.querySelector("[data-label]")).toHaveTextContent(label);
  });

  it("sin novedades ni poco stock, no lleva etiqueta", () => {
    const { container } = renderWithProviders(<ProductCard product={makeProduct()} />);

    expect(container.querySelector("[data-label]")).not.toBeInTheDocument();
  });

  it("si está agotada, no se puede añadir", () => {
    renderWithProviders(<ProductCard product={makeProduct({ is_sold_out: true })} />);

    expect(screen.getByRole("button", { name: "Agotado" })).toBeDisabled();
    expect(screen.queryByRole("button", { name: /Añadir/ })).not.toBeInTheDocument();
  });

  it("«Añadir al carrito» mete la pieza en la cesta y lo confirma", async () => {
    const user = userEvent.setup();
    const addItem = vi.fn();
    renderWithProviders(<ProductCard product={makeProduct()} />, { addItem });

    await user.click(screen.getByRole("button", { name: "Añadir al carrito: Collar Marea" }));

    expect(addItem).toHaveBeenCalledWith("collar-marea");
    expect(screen.getByRole("button", { name: "Añadida: Collar Marea" })).toBeInTheDocument();
    expect(screen.getByText("«Collar Marea» se ha añadido a la cesta")).toBeInTheDocument();
  });

  it("el icono de bolsa (móvil) también añade la pieza", async () => {
    const user = userEvent.setup();
    const addItem = vi.fn();
    renderWithProviders(<ProductCard product={makeProduct()} />, { addItem });

    await user.click(screen.getByRole("button", { name: "Añadir «Collar Marea» a la cesta" }));

    expect(addItem).toHaveBeenCalledWith("collar-marea");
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
      renderWithProviders(<ProductCard product={makeProduct()} />);

      await user.click(screen.getByRole("button", { name: "Añadir al carrito: Collar Marea" }));
      act(() => {
        vi.advanceTimersByTime(2000);
      });

      expect(
        screen.getByRole("button", { name: "Añadir al carrito: Collar Marea" }),
      ).toBeInTheDocument();
    });
  });

  it("en inglés", () => {
    renderWithProviders(
      <ProductCard product={makeProduct({ price_cents: 4550, is_new: true })} />,
      {
        locale: "en",
      },
    );

    expect(screen.getByText("€45.50")).toBeInTheDocument();
    expect(screen.getByText("New")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add to bag: Collar Marea" })).toBeInTheDocument();
  });
});

describe("ProductCard con la cesta de verdad", () => {
  beforeEach(() => {
    clearCart();
  });

  it("al añadir, el numerito de la bolsa sube y se abre la cesta lateral", async () => {
    const user = userEvent.setup();
    render(
      <NextIntlClientProvider locale="es" messages={es}>
        <CartProvider>
          <CartButton />
          <ProductCard product={makeProduct()} />
        </CartProvider>
      </NextIntlClientProvider>,
    );
    expect(screen.queryByTestId("cart-badge")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Añadir al carrito: Collar Marea" }));
    await user.click(screen.getByRole("button", { name: "Añadir «Collar Marea» a la cesta" }));

    expect(screen.getByTestId("cart-badge")).toHaveTextContent("2");
    // Y la cesta lateral se ha abierto
    expect(screen.getByRole("button", { name: "Cesta, 2 piezas" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
  });
});
