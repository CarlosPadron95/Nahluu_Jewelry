// Una API de la cesta de mentira para los tests: hace lo mismo que la de Django
// (backend/apps/cart y backend/apps/shipping) con estas tres piezas y estas zonas.
//
// En un test: vi.stubGlobal("fetch", fetchMock)
import { vi } from "vitest";

import type { CheckedCart, Destination } from "@/lib/types";

export const SHOP: Record<string, { name: string; price_cents: number; stock: number }> = {
  "collar-marea": { name: "Collar Marea", price_cents: 4550, stock: 2 },
  "pendientes-brisa": { name: "Pendientes Brisa", price_cents: 2000, stock: 5 },
  "collar-ola": { name: "Collar Ola", price_cents: 3000, stock: 0 },
};

// Zonas de envío de mentira: precio, envío gratis desde 50 €, plazo y aviso de aduanas
export const ZONES: Record<string, { price: number; estimate: string; customs: boolean }> = {
  "ES-CN": { price: 100, estimate: "1–2 días", customs: false },
  ES: { price: 200, estimate: "3–5 días", customs: true },
  FR: { price: 300, estimate: "5–8 días", customs: true },
};

// La lista del desplegable «País o región»
export const DESTINATIONS: Destination[] = [
  { code: "ES-CN", name: "España (Canarias)" },
  { code: "ES", name: "España (península)" },
  { code: "FR", name: "Francia" },
];

export function fakeApi(
  items: { slug: string; quantity: number }[],
  destination?: string,
): CheckedCart {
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

  // Con destino, también el envío y el total
  cart.shipping = null;
  cart.total_cents = null;
  if (destination) {
    const zone = ZONES[destination];
    if (zone) {
      const price = cart.subtotal_cents >= 5000 ? 0 : zone.price;
      cart.shipping = {
        destination,
        available: true,
        price_cents: price,
        is_free: price === 0,
        free_from_cents: 5000,
        delivery_estimate: zone.estimate,
        customs_notice: zone.customs,
      };
      cart.total_cents = cart.subtotal_cents + price;
    } else {
      cart.shipping = { destination, available: false };
    }
  }
  return cart;
}

/** Respuesta de la API de la cesta para una petición de la web. */
export function fakeCartResponse(options: RequestInit): Response {
  const body = JSON.parse(String(options.body));
  return Response.json(fakeApi(body.items, body.destination));
}

export const fetchMock = vi.fn(async (_url: string, options: RequestInit) =>
  fakeCartResponse(options),
);
