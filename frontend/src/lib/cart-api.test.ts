import { afterEach, describe, expect, it, vi } from "vitest";

import { API_URL } from "./api-client";
import { checkCart } from "./cart-api";

describe("checkCart", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("manda la cesta a la API en el idioma de la página y devuelve su respuesta", async () => {
    const answer = { lines: [], removed: [], subtotal_cents: 0 };
    const fetchMock = vi.fn().mockResolvedValue(Response.json(answer));
    vi.stubGlobal("fetch", fetchMock);

    const result = await checkCart([{ slug: "collar-marea", quantity: 2 }], "en");

    expect(result).toEqual(answer);
    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe(`${API_URL}/cart/?lang=en`);
    expect(options.method).toBe("POST");
    expect(options.headers["Content-Type"]).toBe("application/json");
    expect(JSON.parse(options.body)).toEqual({ items: [{ slug: "collar-marea", quantity: 2 }] });
  });

  it("con destino, lo manda también (para calcular el envío y el total)", async () => {
    const fetchMock = vi.fn().mockResolvedValue(Response.json({ lines: [] }));
    vi.stubGlobal("fetch", fetchMock);

    await checkCart([{ slug: "collar-marea", quantity: 1 }], "es", undefined, "ES-CN");

    const [, options] = fetchMock.mock.calls[0];
    expect(JSON.parse(options.body)).toEqual({
      items: [{ slug: "collar-marea", quantity: 1 }],
      destination: "ES-CN",
    });
  });

  it("si la API responde con error, devuelve null", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("", { status: 500 })));

    expect(await checkCart([], "es")).toBeNull();
  });

  it("si la API está apagada, devuelve null", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));

    expect(await checkCart([], "es")).toBeNull();
  });

  it("si se cancela porque la cesta cambió, devuelve null sin avisar de ningún error", async () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    // Un fetch que espera hasta que lo cancelan
    vi.stubGlobal(
      "fetch",
      vi.fn(
        (_url: string, options: RequestInit) =>
          new Promise((_resolve, reject) => {
            options.signal?.addEventListener("abort", () =>
              reject(new DOMException("Cancelada", "AbortError")),
            );
          }),
      ),
    );
    const controller = new AbortController();

    const request = checkCart([{ slug: "collar-marea", quantity: 1 }], "es", controller.signal);
    controller.abort();

    expect(await request).toBeNull();
    expect(consoleError).not.toHaveBeenCalled();
  });
});
