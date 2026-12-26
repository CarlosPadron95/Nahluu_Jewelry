import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { addToCart, clearCart, getCartSnapshot } from "@/lib/cart-store";
import type { CheckoutStatus } from "@/lib/types";
import en from "@/messages/en.json";
import es from "@/messages/es.json";

import OrderConfirmation from "./OrderConfirmation";

// La dirección de la página (cada test pone su ?session_id=)
let search = "";
vi.mock("next/navigation", () => ({ useSearchParams: () => new URLSearchParams(search) }));

const push = vi.fn();
vi.mock("@/i18n/navigation", async () => ({
  ...(await import("@/test/mock-navigation")),
  useRouter: () => ({ push, replace: () => {} }),
}));

/** Respuesta de /checkout/status/ con el estado de la sesión y del pedido. */
function status(
  session: CheckoutStatus["status"],
  order: CheckoutStatus["order"]["status"],
): CheckoutStatus {
  return {
    status: session,
    order: {
      number: "NH-2026-00007",
      status: order,
      email: "ana@example.com",
      total_cents: 4650,
      currency: "EUR",
    },
  };
}

function answer(body: CheckoutStatus | null) {
  const fetchMock = vi.fn<(url: string, options?: RequestInit) => Promise<Response>>(
    async (url) => {
      if (url.includes("/checkout/cancel/")) return Response.json({ order_status: "expired" });
      return body
        ? Response.json(body)
        : Response.json({ detail: "No encontrado." }, { status: 404 });
    },
  );
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

function renderPage(locale: "es" | "en" = "es") {
  render(
    <NextIntlClientProvider locale={locale} messages={locale === "es" ? es : en}>
      <OrderConfirmation />
    </NextIntlClientProvider>,
  );
}

describe("OrderConfirmation (página después de pagar)", () => {
  beforeEach(() => {
    search = "?session_id=cs_test_abc";
    push.mockClear();
    clearCart();
    addToCart("collar-marea");
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("pagado: da las gracias, enseña el número de pedido y vacía la cesta", async () => {
    const fetchMock = answer(status("complete", "paid"));
    renderPage();

    expect(screen.getByText("Comprobando tu pago…")).toBeInTheDocument();
    expect(
      await screen.findByRole("heading", { level: 1, name: "¡Gracias por tu compra!" }),
    ).toBeVisible();
    expect(screen.getByText(/Hemos recibido tu pedido por/)).toHaveTextContent("46,50 €");
    expect(screen.getByText("NH-2026-00007")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Seguir comprando" })).toHaveAttribute(
      "href",
      "/tienda",
    );
    expect(getCartSnapshot()).toEqual([]);
    expect(fetchMock.mock.calls[0][0]).toContain("/checkout/status/?session_id=cs_test_abc");
  });

  it("pago terminado pero sin confirmar por el banco: el pedido está hecho", async () => {
    answer(status("complete", "pending_payment"));
    renderPage();

    expect(
      await screen.findByRole("heading", { name: "Estamos confirmando tu pago" }),
    ).toBeVisible();
    expect(screen.getByText(/Tu pedido NH-2026-00007 está hecho/)).toBeInTheDocument();
    expect(getCartSnapshot()).toEqual([]);
  });

  it("sin terminar: no se ha cobrado nada; «Volver al pago» cierra la sesión y vuelve a pagar", async () => {
    const fetchMock = answer(status("open", "pending_payment"));
    const user = userEvent.setup();
    renderPage();

    await user.click(await screen.findByRole("button", { name: "Volver al pago" }));

    expect(screen.getByRole("heading", { name: "El pago no se ha completado" })).toBeVisible();
    const cancel = fetchMock.mock.calls.find(([url]) => url.includes("/checkout/cancel/"));
    expect(JSON.parse(String(cancel?.[1]?.body))).toEqual({ session_id: "cs_test_abc" });
    expect(push).toHaveBeenCalledWith("/pagar");
    // La cesta sigue ahí para volver a intentarlo
    expect(getCartSnapshot()).toHaveLength(1);
  });

  it("caducado: lo dice y lleva a la cesta", async () => {
    answer(status("expired", "expired"));
    renderPage();

    expect(
      await screen.findByRole("heading", { name: "Se acabó el tiempo para pagar" }),
    ).toBeVisible();
    expect(screen.getByRole("link", { name: "Ir a la cesta" })).toHaveAttribute("href", "/cesta");
    expect(getCartSnapshot()).toHaveLength(1);
  });

  it("sesión que no existe: no se ha podido comprobar", async () => {
    answer(null);
    renderPage();

    expect(
      await screen.findByRole("heading", { name: "No hemos podido comprobar tu pago" }),
    ).toBeVisible();
    expect(getCartSnapshot()).toHaveLength(1);
  });

  it("sin session_id en la dirección: no llama a la API", async () => {
    search = "";
    const fetchMock = answer(status("complete", "paid"));
    renderPage();

    expect(
      await screen.findByRole("heading", { name: "No hemos podido comprobar tu pago" }),
    ).toBeVisible();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("en inglés", async () => {
    answer(status("complete", "paid"));
    renderPage("en");

    expect(
      await screen.findByRole("heading", { name: "Thank you for your purchase!" }),
    ).toBeVisible();
    expect(screen.getByText(/We've received your order for/)).toHaveTextContent("€46.50");
  });
});
