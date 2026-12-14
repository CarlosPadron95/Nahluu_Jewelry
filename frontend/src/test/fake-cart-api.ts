// Una API de la cesta de mentira para los tests: hace lo mismo que la de Django
// (backend/apps/cart) con estas tres piezas.
//
// En un test: vi.stubGlobal("fetch", fetchMock)
import { vi } from "vitest";

import type { CheckedCart } from "@/lib/types";

export const SHOP: Record<string, { name: string; price_cents: number; stock: number }> = {
  "collar-marea": { name: "Collar Marea", price_cents: 4550, stock: 2 },
  "pendientes-brisa": { name: "Pendientes Brisa", price_cents: 2000, stock: 5 },
  "collar-ola": { name: "Collar Ola", price_cents: 3000, stock: 0 },
};

export function fakeApi(items: { slug: string; quantity: number }[]): CheckedCart {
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

export const fetchMock = vi.fn(async (_url: string, options: RequestInit) =>
  Response.json(fakeApi(JSON.parse(String(options.body)).items)),
);
