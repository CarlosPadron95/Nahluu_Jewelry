// Lo que se ve en la cesta: junta la cesta del navegador con lo que dice la API.
//
// - Las unidades salen del navegador: al pulsar − o +, el número cambia al momento.
// - Nombres, fotos y precios salen de la API (nunca del navegador).
// - Los totales se calculan con los precios de la API y las unidades del navegador,
//   así cambian a la vez que el número, sin esperar a que la API conteste.
//   Cuando contesta, confirma o corrige (y lo que se cobra lo decide siempre la API).
import { MAX_QUANTITY_PER_ITEM, type CartItem } from "./cart-store";
import type { CheckedCart, Photo } from "./types";

export type CartViewLine = {
  slug: string;
  name: string;
  image: Photo | null;
  priceCents: number;
  quantity: number;
  lineTotalCents: number;
  // ¿Se puede pulsar «+»?
  canIncrease: boolean;
  // Por qué no: "max" (10 por pieza) o "stock" (no quedan más unidades)
  limit: "max" | "stock" | null;
};

export type CartView = {
  lines: CartViewLine[];
  // Piezas que la API aún no ha comprobado (recién añadidas): se ven como «cargando»
  pendingCount: number;
  subtotalCents: number;
  freeShipping: {
    thresholdCents: number;
    remainingCents: number;
    // De 0 a 1: cuánto se ha llenado la barra
    progress: number;
  };
};

/** Une la cesta del navegador (items) con la última respuesta de la API (checked). */
export function buildCartView(items: CartItem[], checked: CheckedCart): CartView {
  const checkedLines = new Map(checked.lines.map((line) => [line.slug, line]));
  const removedSlugs = new Set(checked.removed.map((removed) => removed.slug));

  const lines: CartViewLine[] = [];
  let pendingCount = 0;

  // Mismo orden que la cesta del navegador
  for (const item of items) {
    const line = checkedLines.get(item.slug);
    if (!line) {
      // Si la API la quitó, enseguida desaparece también del navegador
      if (!removedSlugs.has(item.slug)) pendingCount += 1;
      continue;
    }

    const atMax = item.quantity >= MAX_QUANTITY_PER_ITEM;
    // La API dice «no hay más» para las unidades que comprobó; si ahora hay menos, sí se puede
    const atStock = line.max_reached && item.quantity >= line.quantity;

    lines.push({
      slug: line.slug,
      name: line.name,
      image: line.image,
      priceCents: line.price_cents,
      quantity: item.quantity,
      lineTotalCents: line.price_cents * item.quantity,
      canIncrease: !atMax && !atStock,
      limit: atMax ? "max" : atStock ? "stock" : null,
    });
  }

  const subtotalCents = lines.reduce((total, line) => total + line.lineTotalCents, 0);
  const thresholdCents = checked.free_shipping.threshold_cents;

  return {
    lines,
    pendingCount,
    subtotalCents,
    freeShipping: {
      thresholdCents,
      remainingCents: Math.max(0, thresholdCents - subtotalCents),
      progress: thresholdCents > 0 ? Math.min(1, subtotalCents / thresholdCents) : 1,
    },
  };
}
