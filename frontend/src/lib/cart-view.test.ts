import { describe, expect, it } from "vitest";

import { buildCartView } from "./cart-view";
import type { CheckedCart, CheckedCartLine } from "./types";

/** Una línea como la que devuelve la API. */
function apiLine(slug: string, fields: Partial<CheckedCartLine> = {}): CheckedCartLine {
  return {
    slug,
    name: slug,
    price_cents: 2000,
    image: null,
    quantity: 1,
    line_total_cents: 2000,
    max_reached: false,
    was_reduced: false,
    ...fields,
  };
}

/** Una respuesta de la API con estas líneas. */
function checked(lines: CheckedCartLine[], removed: CheckedCart["removed"] = []): CheckedCart {
  return {
    lines,
    removed,
    item_count: 0,
    subtotal_cents: 0,
    currency: "EUR",
    free_shipping: { threshold_cents: 5000, remaining_cents: 5000 },
  };
}

describe("buildCartView", () => {
  it("usa las unidades del navegador y los precios de la API", () => {
    const view = buildCartView(
      [{ slug: "collar-marea", quantity: 3 }],
      checked([apiLine("collar-marea", { price_cents: 4550, quantity: 2 })]),
    );

    expect(view.lines[0]).toMatchObject({
      slug: "collar-marea",
      quantity: 3,
      priceCents: 4550,
      lineTotalCents: 13650,
    });
    expect(view.subtotalCents).toBe(13650);
  });

  it("respeta el orden de la cesta del navegador", () => {
    const view = buildCartView(
      [
        { slug: "b", quantity: 1 },
        { slug: "a", quantity: 1 },
      ],
      checked([apiLine("a"), apiLine("b")]),
    );

    expect(view.lines.map((line) => line.slug)).toEqual(["b", "a"]);
  });

  it("cuenta como pendientes las piezas que la API aún no ha comprobado", () => {
    const view = buildCartView(
      [
        { slug: "a", quantity: 1 },
        { slug: "nueva", quantity: 1 },
        { slug: "agotada", quantity: 1 },
      ],
      checked([apiLine("a")], [{ slug: "agotada", name: "Agotada", reason: "sold_out" }]),
    );

    expect(view.lines.map((line) => line.slug)).toEqual(["a"]);
    // La agotada no cuenta: la API ya la ha quitado
    expect(view.pendingCount).toBe(1);
  });

  it("lo que falta para el envío gratis y cuánto se llena la barra", () => {
    const view = buildCartView([{ slug: "a", quantity: 1 }], checked([apiLine("a")]));

    expect(view.freeShipping).toEqual({
      thresholdCents: 5000,
      remainingCents: 3000,
      progress: 0.4,
    });
  });

  it("con 50 € o más, el envío es gratis y la barra está llena", () => {
    const view = buildCartView([{ slug: "a", quantity: 3 }], checked([apiLine("a")]));

    expect(view.freeShipping.remainingCents).toBe(0);
    expect(view.freeShipping.progress).toBe(1);
  });

  describe("botón «+»", () => {
    it("se puede pulsar si quedan unidades", () => {
      const view = buildCartView([{ slug: "a", quantity: 2 }], checked([apiLine("a")]));

      expect(view.lines[0]).toMatchObject({ canIncrease: true, limit: null });
    });

    it("no se puede pulsar si la API dice que no quedan más", () => {
      const view = buildCartView(
        [{ slug: "a", quantity: 2 }],
        checked([apiLine("a", { quantity: 2, max_reached: true })]),
      );

      expect(view.lines[0]).toMatchObject({ canIncrease: false, limit: "stock" });
    });

    it("se vuelve a poder pulsar al quitar una unidad", () => {
      const view = buildCartView(
        [{ slug: "a", quantity: 1 }],
        checked([apiLine("a", { quantity: 2, max_reached: true })]),
      );

      expect(view.lines[0].canIncrease).toBe(true);
    });

    it("nunca más de 10 unidades de una pieza", () => {
      const view = buildCartView([{ slug: "a", quantity: 10 }], checked([apiLine("a")]));

      expect(view.lines[0]).toMatchObject({ canIncrease: false, limit: "max" });
    });
  });
});
