// Envíos: los destinos a los que se envía (solo en el servidor, por la caché).
// Las partes de España están en spain-destinations.ts, que también usa el navegador.
import { cacheLife, cacheTag } from "next/cache";

import { apiGet } from "./api-client";
import type { Destination } from "./types";

/**
 * Destinos de las zonas de envío activas, con su nombre en el idioma de la página
 * (la lista del desplegable «País o región» al pagar). Se guarda unos minutos en caché.
 */
export async function getShippingDestinations(locale: string): Promise<Destination[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("shipping");
  const data = await apiGet<{ destinations: Destination[] }>("/shipping/destinations/", locale);
  return data?.destinations ?? [];
}
