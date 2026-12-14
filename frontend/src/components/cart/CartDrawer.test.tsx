import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NextIntlClientProvider } from "next-intl";
import type { ImgHTMLAttributes } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { addToCart, clearCart, getCartSnapshot } from "@/lib/cart-store";
import type { CheckedCart } from "@/lib/types";
import en from "@/messages/en.json";
import es from "@/messages/es.json";

import CartButton from "./CartButton";
import { CartProvider } from "./cart-context";
import CartDrawer from "./CartDrawer";

vi.mock("@/i18n/navigation", () => import("@/test/mock-navigation"));
vi.mock("next/image", () => ({
  default: ({ src, alt, className }: ImgHTMLAttributes<HTMLImageElement>) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt ?? ""} className={className} />
  ),
}));

// --- Una API de mentira que hace lo mismo que la de Django (backend/apps/cart) ---

const SHOP: Record<string, { name: string; price_cents: number; stock: number }> = {
  "collar-marea": { name: "Collar Marea", price_cents: 4550, stock: 2 },
  "pendientes-brisa": { name: "Pendientes Brisa", price_cents: 2000, stock: 5 },
  "collar-ola": { name: "Collar Ola", price_cents: 3000, stock: 0 },
};

function fakeApi(items: { slug: string; quantity: number }[]): CheckedCart {
  const cart: CheckedCart = {
    lines: [],
    removed: [],
    item_count: 0,
    subtotal_cents: 0,
    currency: "EUR",
    free_shipping: { threshold_cents: 5000, remaining_cents: 5000 },
  };
  for (const { slug, quantity: requested } of items) {
    const piece = SHOP[slug];
    if (!piece) {
      cart.removed.push({ slug, name: null, reason: "unavailable" });
    } else if (piece.stock === 0) {
      cart.removed.push({ slug, name: piece.name, reason: "sold_out" });
    } else {
      const max = Math.min(piece.stock, 10);
      const quantity = Math.min(requested, max);
      cart.lines.push({
        slug,
        name: piece.name,
        price_cents: piece.price_cents,
        image: null,
        quantity,
        line_total_cents: piece.price_cents * quantity,
        max_reached: quantity >= max,
        was_reduced: quantity < requested,
      });
    }
  }
  cart.item_count = cart.lines.reduce((total, line) => total + line.quantity, 0);
  cart.subtotal_cents = cart.lines.reduce((total, line) => total + line.line_total_cents, 0);
  cart.free_shipping.remaining_cents = Math.max(0, 5000 - cart.subtotal_cents);
  return cart;
}

const fetchMock = vi.fn(async (_url: string, options: RequestInit) =>
  Response.json(fakeApi(JSON.parse(String(options.body)).items)),
);

/** Pinta la bolsa de la cabecera y la cesta lateral, con la cesta de verdad. */
function renderCart(locale: "es" | "en" = "es") {
  render(
    <NextIntlClientProvider locale={locale} messages={locale === "es" ? es : en}>
      <CartProvider>
        <CartButton />
        <CartDrawer />
      </CartProvider>
    </NextIntlClientProvider>,
  );
}

/** Abre la cesta pulsando la bolsa. */
async function openCart(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole("button", { name: /^(Cesta|Bag)/ }));
  return screen.getByRole("dialog");
}

describe("CartDrawer", () => {
  beforeEach(() => {
    clearCart();
    fetchMock.mockClear();
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("está cerrada hasta que se pulsa la bolsa", () => {
    renderCart();

    const drawer = screen.getByRole("dialog", { hidden: true });
    expect(drawer).toHaveAttribute("data-open", "false");
    expect(drawer).toHaveAttribute("inert");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("al abrirse, el foco va a «Cerrar» y se ven las piezas con sus precios", async () => {
    const user = userEvent.setup();
    addToCart("collar-marea");
    addToCart("pendientes-brisa", 2);
    renderCart();

    const drawer = await openCart(user);

    expect(drawer).toHaveAttribute("data-open", "true");
    expect(screen.getByRole("button", { name: "Cerrar la cesta" })).toHaveFocus();
    expect(await within(drawer).findByRole("link", { name: "Collar Marea" })).toHaveAttribute(
      "href",
      "/producto/collar-marea",
    );
    expect(within(drawer).getByText("2 × 20 €")).toBeInTheDocument();
    expect(within(drawer).getByText("85,50 €")).toBeInTheDocument(); // subtotal
    expect(within(drawer).getByText("Tienes envío gratis en Europa")).toBeInTheDocument();
    expect(within(drawer).getByRole("link", { name: "Ver cesta" })).toHaveAttribute(
      "href",
      "/cesta",
    );
  });

  it("dice cuánto falta para el envío gratis", async () => {
    const user = userEvent.setup();
    addToCart("pendientes-brisa");
    renderCart();

    const drawer = await openCart(user);

    expect(await within(drawer).findByText("30 €")).toBeInTheDocument();
    expect(drawer).toHaveTextContent("Te faltan 30 € para el envío gratis en Europa");
  });

  it("vacía: invita a ir a la tienda sin preguntar a la API", async () => {
    const user = userEvent.setup();
    renderCart();

    const drawer = await openCart(user);

    expect(within(drawer).getByText("Tu cesta está vacía")).toBeInTheDocument();
    expect(within(drawer).getByRole("link", { name: "Ir a la tienda" })).toHaveAttribute(
      "href",
      "/tienda",
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("los botones − y + cambian las unidades al momento", async () => {
    const user = userEvent.setup();
    addToCart("pendientes-brisa");
    renderCart();
    const drawer = await openCart(user);

    await user.click(
      await within(drawer).findByRole("button", {
        name: "Añadir una unidad de «Pendientes Brisa»",
      }),
    );

    expect(getCartSnapshot()).toEqual([{ slug: "pendientes-brisa", quantity: 2 }]);
    expect(within(drawer).getByText("2 × 20 €")).toBeInTheDocument();

    await user.click(
      within(drawer).getByRole("button", { name: "Quitar una unidad de «Pendientes Brisa»" }),
    );

    expect(getCartSnapshot()).toEqual([{ slug: "pendientes-brisa", quantity: 1 }]);
    // Con 1 unidad, «−» no se puede pulsar (para quitarla está «Quitar»)
    expect(
      within(drawer).getByRole("button", { name: "Quitar una unidad de «Pendientes Brisa»" }),
    ).toBeDisabled();
  });

  it("cuando no quedan más unidades, «+» se desactiva y lo dice", async () => {
    const user = userEvent.setup();
    addToCart("collar-marea"); // quedan 2
    renderCart();
    const drawer = await openCart(user);

    await user.click(
      await within(drawer).findByRole("button", { name: "Añadir una unidad de «Collar Marea»" }),
    );

    await waitFor(() =>
      expect(
        within(drawer).getByRole("button", { name: "Añadir una unidad de «Collar Marea»" }),
      ).toBeDisabled(),
    );
    expect(within(drawer).getByText("No quedan más unidades")).toBeInTheDocument();
  });

  it("«Quitar» pregunta antes de quitar nada", async () => {
    const user = userEvent.setup();
    addToCart("collar-marea");
    renderCart();
    const drawer = await openCart(user);

    await user.click(
      await within(drawer).findByRole("button", { name: "Quitar «Collar Marea» de la cesta" }),
    );

    expect(within(drawer).getByText("¿Quitar esta pieza de tu cesta?")).toHaveFocus();
    expect(getCartSnapshot()).toEqual([{ slug: "collar-marea", quantity: 1 }]);
  });

  it("«Sí, quitar» quita la pieza y el foco pasa al título", async () => {
    const user = userEvent.setup();
    addToCart("collar-marea");
    addToCart("pendientes-brisa");
    renderCart();
    const drawer = await openCart(user);

    await user.click(
      await within(drawer).findByRole("button", { name: "Quitar «Collar Marea» de la cesta" }),
    );
    await user.click(
      within(drawer).getByRole("button", { name: "Sí, quitar «Collar Marea» de la cesta" }),
    );

    expect(getCartSnapshot()).toEqual([{ slug: "pendientes-brisa", quantity: 1 }]);
    expect(within(drawer).queryByText("Collar Marea")).not.toBeInTheDocument();
    expect(within(drawer).getByRole("heading", { name: /Cesta/ })).toHaveFocus();
  });

  it("«Cancelar» deja la pieza y el foco vuelve a «Quitar»", async () => {
    const user = userEvent.setup();
    addToCart("collar-marea");
    renderCart();
    const drawer = await openCart(user);
    const remove = await within(drawer).findByRole("button", {
      name: "Quitar «Collar Marea» de la cesta",
    });

    await user.click(remove);
    await user.click(
      within(drawer).getByRole("button", { name: "Cancelar y dejar «Collar Marea» en la cesta" }),
    );

    expect(getCartSnapshot()).toEqual([{ slug: "collar-marea", quantity: 1 }]);
    expect(within(drawer).queryByText("¿Quitar esta pieza de tu cesta?")).not.toBeInTheDocument();
    expect(
      within(drawer).getByRole("button", { name: "Quitar «Collar Marea» de la cesta" }),
    ).toHaveFocus();
  });

  it("Escape durante la pregunta solo la cancela (la cesta sigue abierta)", async () => {
    const user = userEvent.setup();
    addToCart("collar-marea");
    renderCart();
    const drawer = await openCart(user);

    await user.click(
      await within(drawer).findByRole("button", { name: "Quitar «Collar Marea» de la cesta" }),
    );
    await user.keyboard("{Escape}");

    expect(drawer).toHaveAttribute("data-open", "true");
    expect(within(drawer).queryByText("¿Quitar esta pieza de tu cesta?")).not.toBeInTheDocument();
    expect(getCartSnapshot()).toEqual([{ slug: "collar-marea", quantity: 1 }]);
  });

  it("quita las piezas agotadas y avisa", async () => {
    const user = userEvent.setup();
    addToCart("collar-ola"); // agotado
    addToCart("pendientes-brisa");
    renderCart();
    const drawer = await openCart(user);

    expect(
      await within(drawer).findByText("«Collar Ola» se ha agotado y la hemos quitado de tu cesta."),
    ).toBeInTheDocument();
    expect(getCartSnapshot()).toEqual([{ slug: "pendientes-brisa", quantity: 1 }]);
  });

  it("quita las piezas que ya no existen y avisa sin dar su nombre", async () => {
    const user = userEvent.setup();
    addToCart("pieza-retirada");
    renderCart();
    const drawer = await openCart(user);

    expect(
      await within(drawer).findByText(
        "Una pieza ya no está disponible y la hemos quitado de tu cesta.",
      ),
    ).toBeInTheDocument();
    expect(within(drawer).getByText("Tu cesta está vacía")).toBeInTheDocument();
  });

  it("si había más unidades de las que quedan, las ajusta y avisa", async () => {
    const user = userEvent.setup();
    addToCart("collar-marea", 5); // quedan 2
    renderCart();
    const drawer = await openCart(user);

    expect(
      await within(drawer).findByText(
        "Hemos ajustado las unidades de «Collar Marea» a las que quedan.",
      ),
    ).toBeInTheDocument();
    expect(getCartSnapshot()).toEqual([{ slug: "collar-marea", quantity: 2 }]);
  });

  it("si la API no responde, lo dice y deja reintentar", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    fetchMock.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    const user = userEvent.setup();
    addToCart("collar-marea");
    renderCart();
    const drawer = await openCart(user);

    await user.click(await within(drawer).findByRole("button", { name: "Reintentar" }));

    expect(await within(drawer).findByRole("link", { name: "Collar Marea" })).toBeInTheDocument();
  });

  it("Escape la cierra y el foco vuelve a la bolsa", async () => {
    const user = userEvent.setup();
    renderCart();
    const drawer = await openCart(user);

    await user.keyboard("{Escape}");

    expect(drawer).toHaveAttribute("data-open", "false");
    expect(screen.getByRole("button", { name: "Cesta" })).toHaveFocus();
  });

  it("pulsar «Ver cesta» la cierra", async () => {
    const user = userEvent.setup();
    addToCart("collar-marea");
    renderCart();
    const drawer = await openCart(user);

    await user.click(await within(drawer).findByRole("link", { name: "Ver cesta" }));

    expect(drawer).toHaveAttribute("data-open", "false");
  });

  it("al cerrarla y volver a abrirla, los avisos ya no están", async () => {
    const user = userEvent.setup();
    addToCart("collar-ola"); // agotado
    renderCart();
    const drawer = await openCart(user);
    await within(drawer).findByText(/se ha agotado/);

    await user.keyboard("{Escape}");
    await openCart(user);

    expect(within(drawer).queryByText(/se ha agotado/)).not.toBeInTheDocument();
  });

  it("en inglés", async () => {
    const user = userEvent.setup();
    addToCart("pendientes-brisa");
    renderCart("en");
    const drawer = await openCart(user);

    expect(await within(drawer).findByRole("link", { name: "Pendientes Brisa" })).toBeVisible();
    expect(drawer).toHaveTextContent("You're €30 away from free shipping in Europe");
    expect(within(drawer).getByRole("link", { name: "View bag" })).toBeInTheDocument();
    expect(fetchMock.mock.calls[0][0]).toContain("lang=en");
  });

  it("las comprobaciones viejas no pisan a las nuevas", async () => {
    const user = userEvent.setup();
    addToCart("pendientes-brisa");
    renderCart();
    const drawer = await openCart(user);
    const plus = await within(drawer).findByRole("button", {
      name: "Añadir una unidad de «Pendientes Brisa»",
    });

    // Tres + seguidos: se manda una sola petición con la cantidad final
    fetchMock.mockClear();
    await user.click(plus);
    await user.click(plus);
    await user.click(plus);
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 400));
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(JSON.parse(String(fetchMock.mock.calls[0][1].body)).items).toEqual([
      { slug: "pendientes-brisa", quantity: 4 },
    ]);
  });
});
