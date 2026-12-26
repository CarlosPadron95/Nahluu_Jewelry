// Comprobación de la cesta con la API (POST /cart/, ver backend/apps/cart).
//
// El navegador solo guarda qué piezas hay y cuántas. La API devuelve los nombres,
// las fotos y los precios de verdad, y quita o ajusta lo que ya no se puede comprar.
//
// Esta petición la hace el navegador, no el servidor de Next.js: por eso Django
// solo la acepta si viene de nuestra web (CORS_ALLOWED_ORIGINS en el .env del backend).
import { buildApiUrl } from "./api-client";
import type { CartItem } from "./cart-store";
import type { CheckedCart } from "./types";

// Si la API no contesta en este tiempo, dejamos de esperar
const TIMEOUT_MS = 8000;

/**
 * Manda la cesta a la API y devuelve la cesta comprobada.
 * Devuelve null si la API falla, tarda demasiado o la petición se cancela.
 *
 * signal: para cancelar la petición si la cesta cambia mientras esperamos.
 * destination: en la página de pago, a dónde se envía ("FR", "ES-CN"...),
 *              para que la API calcule también el envío y el total.
 */
export async function checkCart(
  items: CartItem[],
  locale: string,
  signal?: AbortSignal,
  destination?: string,
): Promise<CheckedCart | null> {
  const url = buildApiUrl("/cart/", locale);

  // Se cancela por dos motivos: porque lo pide quien llama o porque se acaba el tiempo
  const controller = new AbortController();
  const cancel = () => controller.abort();
  const timer = setTimeout(cancel, TIMEOUT_MS);
  signal?.addEventListener("abort", cancel);

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      body: JSON.stringify(destination ? { items, destination } : { items }),
      signal: controller.signal,
    });
    if (!response.ok) {
      console.error(`[api] ${response.status} en ${url}`);
      return null;
    }
    return (await response.json()) as CheckedCart;
  } catch {
    // Si la hemos cancelado nosotros (la cesta cambió), no es un error
    if (!signal?.aborted) {
      console.error(`[api] No se pudo comprobar la cesta en ${url}`);
    }
    return null;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", cancel);
  }
}
