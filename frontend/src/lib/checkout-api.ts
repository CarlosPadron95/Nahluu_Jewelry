// Llamadas del navegador a la API del pago (ver backend/apps/orders/views.py).
//
//   createCheckout()     crea el pedido, reserva las piezas y abre el pago en Stripe
//   cancelCheckout()     el cliente vuelve atrás: se cierra el pago y se liberan las piezas
//   getCheckoutStatus()  cómo ha ido el pago (página a la que vuelve Stripe)
import { buildApiUrl } from "./api-client";
import type { CartItem } from "./cart-store";
import type { CheckoutStatus } from "./types";

// Lo que se rellena en el formulario de pago
export type CheckoutFormData = {
  email: string;
  name: string;
  phone: string;
  address_line1: string;
  address_line2: string;
  postal_code: string;
  city: string;
  region: string;
  destination: string;
};

// Por qué no se ha podido crear el pago (la web enseña un mensaje para cada uno)
export type CheckoutErrorCode =
  | "invalid_data" // algún campo no vale (fields dice cuáles)
  | "empty_cart"
  | "cart_changed" // hay que revisar la cesta
  | "shipping_unavailable"
  | "postal_code_mismatch" // el código postal es de otra parte de España
  | "too_many_attempts"
  | "unavailable"; // la API o Stripe no responden, o faltan las claves

export type CheckoutResult =
  | { ok: true; clientSecret: string; orderNumber: string }
  | {
      ok: false;
      code: CheckoutErrorCode;
      // Campos con errores (con invalid_data)
      fields?: string[];
      // La parte de España que corresponde al código postal (con postal_code_mismatch)
      expectedDestination?: string;
    };

const KNOWN_CODES: CheckoutErrorCode[] = [
  "empty_cart",
  "cart_changed",
  "shipping_unavailable",
  "postal_code_mismatch",
];

async function postJson(url: string, body: unknown): Promise<Response> {
  return fetch(url, {
    method: "POST",
    headers: { Accept: "application/json", "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

/** Crea el pedido y la sesión de pago de Stripe. */
export async function createCheckout(
  items: CartItem[],
  form: CheckoutFormData,
  locale: string,
): Promise<CheckoutResult> {
  let response: Response;
  try {
    response = await postJson(buildApiUrl("/checkout/", locale), { items, ...form });
  } catch {
    return { ok: false, code: "unavailable" };
  }

  if (response.status === 201) {
    const data = (await response.json()) as { client_secret: string; order_number: string };
    return { ok: true, clientSecret: data.client_secret, orderNumber: data.order_number };
  }
  if (response.status === 429) {
    return { ok: false, code: "too_many_attempts" };
  }

  const data = (await response.json().catch(() => ({}))) as Record<string, unknown>;
  const code = data.code as CheckoutErrorCode | undefined;
  if (code && KNOWN_CODES.includes(code)) {
    return {
      ok: false,
      code,
      expectedDestination: (data.expected_destination as string | undefined) ?? undefined,
    };
  }
  // Errores de los campos: {"email": ["..."], "postal_code": ["..."]}
  if (response.status === 400) {
    return { ok: false, code: "invalid_data", fields: Object.keys(data) };
  }
  return { ok: false, code: "unavailable" };
}

/**
 * El id de la sesión de pago va dentro del client_secret:
 * "cs_test_abc_secret_xyz" → "cs_test_abc".
 */
export function sessionIdFromClientSecret(clientSecret: string): string {
  return clientSecret.split("_secret_")[0];
}

/** Cierra la sesión de pago (el cliente vuelve atrás). Si falla, no pasa nada grave. */
export async function cancelCheckout(sessionId: string, locale: string): Promise<void> {
  try {
    await postJson(buildApiUrl("/checkout/cancel/", locale), { session_id: sessionId });
  } catch {
    // Si no se puede cerrar ahora, la sesión caduca sola a los 31 minutos
  }
}

/** Cómo ha ido el pago. null si la API no responde o la sesión no existe. */
export async function getCheckoutStatus(
  sessionId: string,
  locale: string,
): Promise<CheckoutStatus | null> {
  try {
    const url = buildApiUrl("/checkout/status/", locale, { session_id: sessionId });
    const response = await fetch(url, { headers: { Accept: "application/json" } });
    if (!response.ok) return null;
    return (await response.json()) as CheckoutStatus;
  } catch {
    return null;
  }
}
