// España va en cinco partes (como en backend/apps/shipping/destinations.py):
// península, Canarias, Baleares, Ceuta y Melilla. Cada una tiene su envío.
//
// Lo usa el formulario de pago (en el navegador) para elegir la parte de España
// según el código postal.

const SPAIN_PARTS = ["ES", "ES-CN", "ES-IB", "ES-CE", "ES-ML"];

// Primeros 2 números del código postal → parte de España
const SPAIN_POSTAL_PREFIXES: Record<string, string> = {
  "35": "ES-CN", // Las Palmas
  "38": "ES-CN", // Santa Cruz de Tenerife
  "07": "ES-IB", // Islas Baleares
  "51": "ES-CE", // Ceuta
  "52": "ES-ML", // Melilla
};

/** ¿Es una parte de España? ("ES", "ES-CN"...) */
export function isSpainDestination(code: string): boolean {
  return SPAIN_PARTS.includes(code);
}

/**
 * Parte de España según el código postal: "35001" → "ES-CN".
 * Con menos de 2 números todavía no se sabe: devuelve null.
 */
export function spainDestinationForPostalCode(postalCode: string): string | null {
  const start = postalCode.trim().slice(0, 2);
  if (!/^\d{2}$/.test(start)) return null;
  return SPAIN_POSTAL_PREFIXES[start] ?? "ES";
}
