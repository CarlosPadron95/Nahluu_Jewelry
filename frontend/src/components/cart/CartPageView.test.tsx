import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NextIntlClientProvider } from "next-intl";
import type { ImgHTMLAttributes } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { addToCart, clearCart, getCartSnapshot } from "@/lib/cart-store";
import en from "@/messages/en.json";
import es from "@/messages/es.json";
import { fetchMock } from "@/test/fake-cart-api";

import { CartProvider } from "./cart-context";
import CartPageView from "./CartPageView";

vi.mock("@/i18n/navigation", () => import("@/test/mock-navigation"));
vi.mock("next/image", () => ({
  default: ({ src, alt, className }: ImgHTMLAttributes<HTMLImageElement>) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt ?? ""} className={className} />
  ),
}));

// En la página de verdad, aquí van 4 tarjetas de piezas destacadas
const FEATURED = <section aria-label="Piezas destacadas">4 piezas</section>;

function renderPage(locale: "es" | "en" = "es") {
  render(
    <NextIntlClientProvider locale={locale} messages={locale === "es" ? es : en}>
      <CartProvider>
        <CartPageView featured={FEATURED} />
      </CartProvider>
    </NextIntlClientProvider>,
  );
}

describe("CartPageView (página de la cesta)", () => {
  beforeEach(() => {
    clearCart();
    fetchMock.mockClear();
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("vacía: lo dice, invita a ir a la tienda y enseña las piezas destacadas", () => {
    renderPage();

    expect(screen.getByRole("heading", { level: 1, name: "Tu cesta está vacía" })).toBeVisible();
    expect(screen.getByRole("link", { name: "Ir a la tienda" })).toHaveAttribute("href", "/tienda");
    expect(screen.getByRole("region", { name: "Piezas destacadas" })).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("con piezas: las enseña con el resumen, sin las destacadas", async () => {
    addToCart("collar-marea");
    addToCart("pendientes-brisa", 2);
    renderPage();

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Tu cesta (3)");
    expect(await screen.findByRole("link", { name: "Collar Marea" })).toHaveAttribute(
      "href",
      "/producto/collar-marea",
    );
    const summary = screen.getByRole("region", { name: "Resumen" });
    expect(summary).toHaveTextContent("Subtotal85,50 €");
    expect(summary).toHaveTextContent("Tienes envío gratis en Europa");
    expect(within(summary).getByRole("link", { name: "Finalizar compra" })).toHaveAttribute(
      "href",
      "/pagar",
    );
    expect(within(summary).getByRole("link", { name: "Seguir comprando" })).toHaveAttribute(
      "href",
      "/tienda",
    );
    expect(screen.queryByRole("region", { name: "Piezas destacadas" })).not.toBeInTheDocument();
  });

  it("dice cuánto falta para el envío gratis", async () => {
    addToCart("pendientes-brisa");
    renderPage();

    const summary = await screen.findByRole("region", { name: "Resumen" });
    expect(summary).toHaveTextContent("Te faltan 30 € para el envío gratis en Europa");
  });

  it("al quitar la última pieza (tras confirmar) pasa a la cesta vacía", async () => {
    const user = userEvent.setup();
    addToCart("collar-marea");
    renderPage();

    await user.click(
      await screen.findByRole("button", { name: "Quitar «Collar Marea» de la cesta" }),
    );
    // Pregunta antes de quitar
    expect(getCartSnapshot()).toHaveLength(1);
    await user.click(screen.getByRole("button", { name: "Sí, quitar «Collar Marea» de la cesta" }));

    expect(getCartSnapshot()).toEqual([]);
    const title = screen.getByRole("heading", { level: 1, name: "Tu cesta está vacía" });
    expect(title).toHaveFocus();
    expect(screen.getByRole("region", { name: "Piezas destacadas" })).toBeInTheDocument();
  });

  it("avisa si quita una pieza agotada", async () => {
    addToCart("collar-ola"); // agotado
    addToCart("pendientes-brisa");
    renderPage();

    expect(
      await screen.findByText("«Collar Ola» se ha agotado y la hemos quitado de tu cesta."),
    ).toBeInTheDocument();
    expect(getCartSnapshot()).toEqual([{ slug: "pendientes-brisa", quantity: 1 }]);
  });

  it("si la API no responde, lo dice y deja reintentar", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    fetchMock.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    const user = userEvent.setup();
    addToCart("collar-marea");
    renderPage();

    await user.click(await screen.findByRole("button", { name: "Reintentar" }));

    expect(await screen.findByRole("link", { name: "Collar Marea" })).toBeInTheDocument();
  });

  it("en inglés", async () => {
    addToCart("pendientes-brisa");
    renderPage("en");

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Your bag (1)");
    expect(await screen.findByRole("link", { name: "Continue shopping" })).toBeInTheDocument();
  });
});
