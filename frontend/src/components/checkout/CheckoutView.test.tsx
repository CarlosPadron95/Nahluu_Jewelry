import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NextIntlClientProvider } from "next-intl";
import type { ImgHTMLAttributes } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { CartProvider } from "@/components/cart/cart-context";
import { addToCart, clearCart } from "@/lib/cart-store";
import en from "@/messages/en.json";
import es from "@/messages/es.json";
import { DESTINATIONS, fakeCartResponse } from "@/test/fake-cart-api";

import CheckoutView from "./CheckoutView";

vi.mock("@/i18n/navigation", () => import("@/test/mock-navigation"));
vi.mock("next/image", () => ({
  default: ({ src, alt, className }: ImgHTMLAttributes<HTMLImageElement>) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt ?? ""} className={className} />
  ),
}));
// Stripe de mentira: en los tests no se carga nada de js.stripe.com
vi.mock("@stripe/stripe-js/pure", () => ({ loadStripe: vi.fn(async () => ({})) }));
vi.mock("@stripe/react-stripe-js", () => ({
  EmbeddedCheckoutProvider: ({
    options,
    children,
  }: {
    options: { clientSecret: string };
    children: React.ReactNode;
  }) => (
    <div data-testid="stripe" data-client-secret={options.clientSecret}>
      {children}
    </div>
  ),
  EmbeddedCheckout: () => <p>Formulario de Stripe</p>,
}));

// Lo que responde la API al pulsar «Continuar al pago» (cada test pone el suyo)
let checkoutAnswer: () => Response;

// La API de prueba: la cesta, el pago y cerrar el pago
const fetchMock = vi.fn(async (url: string, options: RequestInit) => {
  if (url.includes("/cart/")) return fakeCartResponse(options);
  if (url.includes("/checkout/cancel/")) return Response.json({ order_status: "expired" });
  if (url.includes("/checkout/")) return checkoutAnswer();
  return new Response("", { status: 404 });
});

/** Llamadas a una parte de la API (por ejemplo "/checkout/cancel/"). */
function callsTo(path: string) {
  return fetchMock.mock.calls.filter(([url]) => new URL(url).pathname.endsWith(path));
}

function renderPage(locale: "es" | "en" = "es") {
  render(
    <NextIntlClientProvider locale={locale} messages={locale === "es" ? es : en}>
      <CartProvider>
        <CheckoutView destinations={DESTINATIONS} />
      </CartProvider>
    </NextIntlClientProvider>,
  );
}

/** Rellena el formulario con una dirección de Las Palmas. */
async function fillForm(user: ReturnType<typeof userEvent.setup>) {
  await user.type(await screen.findByLabelText("Email"), "ana@example.com");
  await user.selectOptions(screen.getByLabelText("País o región"), "ES-CN");
  await user.type(screen.getByLabelText("Nombre y apellidos"), "Ana Pérez");
  await user.type(screen.getByLabelText("Dirección"), "Calle Mayor 1");
  await user.type(screen.getByLabelText("Código postal"), "35001");
  await user.type(screen.getByLabelText("Ciudad"), "Las Palmas");
}

describe("CheckoutView (página de pago)", () => {
  beforeEach(() => {
    clearCart();
    fetchMock.mockClear();
    vi.stubGlobal("fetch", fetchMock);
    vi.stubEnv("NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY", "pk_test_de_mentira");
    // jsdom no sabe hacer scroll
    vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    checkoutAnswer = () =>
      Response.json(
        { client_secret: "cs_test_abc_secret_xyz", order_number: "NH-2026-00001" },
        { status: 201 },
      );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("con la cesta vacía: lo dice y lleva a la tienda", () => {
    renderPage();

    expect(screen.getByRole("heading", { level: 1, name: "Tu cesta está vacía" })).toBeVisible();
    expect(screen.getByRole("link", { name: "Ir a la tienda" })).toHaveAttribute("href", "/tienda");
    expect(screen.queryByRole("button", { name: "Continuar al pago" })).not.toBeInTheDocument();
  });

  it("enseña el formulario y el resumen; al elegir el país calcula el envío y el total", async () => {
    const user = userEvent.setup();
    addToCart("collar-marea");
    renderPage();

    expect(screen.getByRole("heading", { level: 1, name: "Finalizar compra" })).toBeVisible();
    const summary = await screen.findByRole("region", { name: "Tu pedido" });
    expect(summary).toHaveTextContent("Collar Marea");
    expect(summary).toHaveTextContent("Subtotal45,50 €");
    expect(summary).toHaveTextContent("EnvíoElige el país");
    expect(summary).not.toHaveTextContent("Total");

    await user.selectOptions(screen.getByLabelText("País o región"), "ES-CN");

    await waitFor(() => expect(summary).toHaveTextContent("Envío1 €"));
    expect(summary).toHaveTextContent("Total46,50 €");
    expect(summary).toHaveTextContent("Plazo de entrega: 1–2 días");
    expect(summary).not.toHaveTextContent("aduana");
    // La API calcula el envío con el destino elegido
    const lastCart = callsTo("/cart/").at(-1)!;
    expect(JSON.parse(String(lastCart[1].body)).destination).toBe("ES-CN");
  });

  it("avisa de la aduana si el destino la tiene", async () => {
    const user = userEvent.setup();
    addToCart("collar-marea");
    renderPage();

    await user.selectOptions(await screen.findByLabelText("País o región"), "FR");

    const summary = screen.getByRole("region", { name: "Tu pedido" });
    await waitFor(() => expect(summary).toHaveTextContent("Envío3 €"));
    expect(summary).toHaveTextContent("aranceles de aduana");
  });

  it("sin rellenar: marca los campos, lleva el foco al primero y no llama a la API", async () => {
    const user = userEvent.setup();
    addToCart("collar-marea");
    renderPage();

    await user.click(await screen.findByRole("button", { name: "Continuar al pago" }));

    expect(screen.getByRole("alert")).toHaveTextContent("Revisa los campos marcados.");
    const email = screen.getByLabelText("Email");
    expect(email).toHaveAttribute("aria-invalid", "true");
    expect(email).toHaveFocus();
    expect(email).toHaveAccessibleDescription(
      "Aquí te escribiremos sobre tu pedido. Rellena este campo.",
    );
    expect(screen.getByLabelText("País o región")).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByLabelText("Teléfono (opcional)")).not.toHaveAttribute("aria-invalid");
    expect(callsTo("/checkout/")).toHaveLength(0);

    // Al escribir, el error de ese campo desaparece
    await user.type(email, "ana@example.com");
    expect(email).not.toHaveAttribute("aria-invalid");
  });

  it("email mal escrito", async () => {
    const user = userEvent.setup();
    addToCart("collar-marea");
    renderPage();

    await fillForm(user);
    await user.clear(screen.getByLabelText("Email"));
    await user.type(screen.getByLabelText("Email"), "ana@example");
    await user.click(screen.getByRole("button", { name: "Continuar al pago" }));

    expect(screen.getByLabelText("Email")).toHaveAccessibleDescription(
      "Aquí te escribiremos sobre tu pedido. Escribe un email válido.",
    );
    expect(callsTo("/checkout/")).toHaveLength(0);
  });

  it("España: si el código postal es de Canarias, cambia el destino y lo avisa", async () => {
    const user = userEvent.setup();
    addToCart("collar-marea");
    renderPage();

    const destination = await screen.findByLabelText("País o región");
    await user.selectOptions(destination, "ES");
    await user.type(screen.getByLabelText("Código postal"), "35001");

    expect(destination).toHaveValue("ES-CN");
    expect(destination).toHaveAccessibleDescription(
      "Por tu código postal, lo enviamos a «España (Canarias)».",
    );
  });

  it("todo bien: aparece el pago de Stripe; «Cambiar» cierra el pago y vuelve a los datos", async () => {
    const user = userEvent.setup();
    addToCart("collar-marea");
    renderPage();

    await fillForm(user);
    await user.click(screen.getByRole("button", { name: "Continuar al pago" }));

    // El pedido se crea con la cesta y los datos del formulario
    const [, options] = callsTo("/checkout/")[0];
    expect(JSON.parse(String(options.body))).toMatchObject({
      items: [{ slug: "collar-marea", quantity: 1 }],
      email: "ana@example.com",
      destination: "ES-CN",
      postal_code: "35001",
    });

    const payment = await screen.findByRole("region", { name: "Pago" });
    expect(screen.getByRole("heading", { level: 1 })).toHaveFocus();
    expect(payment).toHaveTextContent(
      "Ana Pérez · Calle Mayor 1 · 35001 Las Palmas · España (Canarias)",
    );
    expect(within(payment).getByTestId("stripe")).toHaveAttribute(
      "data-client-secret",
      "cs_test_abc_secret_xyz",
    );
    expect(within(payment).getByText("Formulario de Stripe")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Continuar al pago" })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Cambiar los datos de envío" }));

    const [, cancel] = callsTo("/checkout/cancel/")[0];
    expect(JSON.parse(String(cancel.body))).toEqual({ session_id: "cs_test_abc" });
    // Vuelve el formulario con lo que había escrito
    expect(await screen.findByLabelText("Email")).toHaveValue("ana@example.com");
    expect(screen.queryByRole("region", { name: "Pago" })).not.toBeInTheDocument();
  });

  it("sin la clave publicable de Stripe: avisa en vez de romper", async () => {
    vi.stubEnv("NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY", "");
    const user = userEvent.setup();
    addToCart("collar-marea");
    renderPage();

    await fillForm(user);
    await user.click(screen.getByRole("button", { name: "Continuar al pago" }));

    const payment = await screen.findByRole("region", { name: "Pago" });
    expect(within(payment).getByRole("alert")).toHaveTextContent(
      "No hemos podido preparar el pago.",
    );
  });

  it("la cesta ha cambiado: lo dice y enlaza a la cesta", async () => {
    checkoutAnswer = () => Response.json({ code: "cart_changed" }, { status: 409 });
    const user = userEvent.setup();
    addToCart("collar-marea");
    renderPage();

    await fillForm(user);
    await user.click(screen.getByRole("button", { name: "Continuar al pago" }));

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Algunas piezas de tu cesta han cambiado.");
    expect(within(alert).getByRole("link", { name: "Revisar la cesta" })).toHaveAttribute(
      "href",
      "/cesta",
    );
  });

  it("Django dice que el código postal es de otra parte: cambia el destino y lo explica", async () => {
    checkoutAnswer = () =>
      Response.json({ code: "postal_code_mismatch", expected_destination: "ES" }, { status: 400 });
    const user = userEvent.setup();
    addToCart("collar-marea");
    renderPage();

    await fillForm(user);
    await user.click(screen.getByRole("button", { name: "Continuar al pago" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Ese código postal es de «España (península)»: lo hemos cambiado.",
    );
    expect(screen.getByLabelText("País o región")).toHaveValue("ES");
  });

  it("campos que Django no acepta: los marca", async () => {
    checkoutAnswer = () => Response.json({ phone: ["No válido."] }, { status: 400 });
    const user = userEvent.setup();
    addToCart("collar-marea");
    renderPage();

    await fillForm(user);
    await user.click(screen.getByRole("button", { name: "Continuar al pago" }));

    const phone = screen.getByLabelText("Teléfono (opcional)");
    await waitFor(() => expect(phone).toHaveAttribute("aria-invalid", "true"));
    expect(phone).toHaveFocus();
    expect(screen.getByRole("alert")).toHaveTextContent("Revisa los campos marcados.");
  });

  it("si la API o Stripe no responden: lo dice", async () => {
    checkoutAnswer = () => Response.json({ code: "payments_not_configured" }, { status: 503 });
    const user = userEvent.setup();
    addToCart("collar-marea");
    renderPage();

    await fillForm(user);
    await user.click(screen.getByRole("button", { name: "Continuar al pago" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "No hemos podido preparar el pago. Inténtalo de nuevo en unos minutos.",
    );
  });

  it("en inglés", async () => {
    addToCart("collar-marea");
    renderPage("en");

    expect(screen.getByRole("heading", { level: 1, name: "Checkout" })).toBeVisible();
    expect(await screen.findByRole("button", { name: "Continue to payment" })).toBeInTheDocument();
  });
});
