import { afterEach, describe, expect, it, vi } from "vitest";

import { API_URL } from "./api-client";
import {
  cancelCheckout,
  createCheckout,
  getCheckoutStatus,
  sessionIdFromClientSecret,
  type CheckoutFormData,
} from "./checkout-api";

const FORM: CheckoutFormData = {
  email: "ana@example.com",
  name: "Ana Pérez",
  phone: "",
  address_line1: "Calle Mayor 1",
  address_line2: "",
  postal_code: "35001",
  city: "Las Palmas",
  region: "",
  destination: "ES-CN",
};

const ITEMS = [{ slug: "collar-marea", quantity: 1 }];

/** Pone un fetch de prueba que responde siempre lo mismo. */
function answer(status: number, body: unknown) {
  const fetchMock = vi.fn().mockResolvedValue(Response.json(body, { status }));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

describe("createCheckout", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("manda la cesta y los datos, y devuelve el client_secret de Stripe", async () => {
    const fetchMock = answer(201, {
      client_secret: "cs_test_1_secret_x",
      order_number: "NH-2026-00001",
    });

    const result = await createCheckout(ITEMS, FORM, "es");

    expect(result).toEqual({
      ok: true,
      clientSecret: "cs_test_1_secret_x",
      orderNumber: "NH-2026-00001",
    });
    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe(`${API_URL}/checkout/?lang=es`);
    expect(options.method).toBe("POST");
    expect(JSON.parse(options.body)).toEqual({ items: ITEMS, ...FORM });
  });

  it("código postal de otra parte de España: dice cuál le corresponde", async () => {
    answer(400, { code: "postal_code_mismatch", expected_destination: "ES-CN" });

    expect(await createCheckout(ITEMS, FORM, "es")).toEqual({
      ok: false,
      code: "postal_code_mismatch",
      expectedDestination: "ES-CN",
    });
  });

  it("la cesta ha cambiado", async () => {
    answer(409, { code: "cart_changed", detail: "..." });

    expect(await createCheckout(ITEMS, FORM, "es")).toMatchObject({
      ok: false,
      code: "cart_changed",
    });
  });

  it("campos que no valen: dice cuáles", async () => {
    answer(400, { email: ["Introduzca un email válido."], postal_code: ["..."] });

    expect(await createCheckout(ITEMS, FORM, "es")).toEqual({
      ok: false,
      code: "invalid_data",
      fields: ["email", "postal_code"],
    });
  });

  it("demasiados intentos (429)", async () => {
    answer(429, { detail: "..." });

    expect(await createCheckout(ITEMS, FORM, "es")).toEqual({
      ok: false,
      code: "too_many_attempts",
    });
  });

  it("faltan las claves de Stripe o Stripe no responde: no disponible", async () => {
    answer(503, { code: "payments_not_configured" });
    expect(await createCheckout(ITEMS, FORM, "es")).toEqual({ ok: false, code: "unavailable" });

    answer(502, { code: "payment_provider_error" });
    expect(await createCheckout(ITEMS, FORM, "es")).toEqual({ ok: false, code: "unavailable" });
  });

  it("si la API está apagada: no disponible", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));

    expect(await createCheckout(ITEMS, FORM, "es")).toEqual({ ok: false, code: "unavailable" });
  });
});

describe("sessionIdFromClientSecret", () => {
  it("saca el id de la sesión del client_secret", () => {
    expect(sessionIdFromClientSecret("cs_test_a1B2_secret_zZ9")).toBe("cs_test_a1B2");
  });
});

describe("cancelCheckout", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("manda el id de la sesión a /checkout/cancel/", async () => {
    const fetchMock = answer(200, { order_status: "expired" });

    await cancelCheckout("cs_test_1", "en");

    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe(`${API_URL}/checkout/cancel/?lang=en`);
    expect(JSON.parse(options.body)).toEqual({ session_id: "cs_test_1" });
  });

  it("si la API está apagada, no rompe nada", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));

    await expect(cancelCheckout("cs_test_1", "es")).resolves.toBeUndefined();
  });
});

describe("getCheckoutStatus", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("pregunta por la sesión y devuelve la respuesta", async () => {
    const status = {
      status: "complete",
      payment_status: "paid",
      order: { number: "NH-2026-00001" },
    };
    const fetchMock = answer(200, status);

    expect(await getCheckoutStatus("cs_test_1", "es")).toEqual(status);
    expect(fetchMock.mock.calls[0][0]).toBe(
      `${API_URL}/checkout/status/?session_id=cs_test_1&lang=es`,
    );
  });

  it("sesión que no existe o API apagada: null", async () => {
    answer(404, { detail: "No encontrado." });
    expect(await getCheckoutStatus("cs_test_x", "es")).toBeNull();

    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));
    expect(await getCheckoutStatus("cs_test_x", "es")).toBeNull();
  });
});
