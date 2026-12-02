// Cliente básico para hablar con la API de Django.
//
// Regla de oro: si la API falla o tarda demasiado, la web NO se rompe.
// Devolvemos null y cada página decide qué mostrar (por ejemplo, un menú sin fotos).

// Dirección de la API (en local: http://localhost:8000/api)
export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api";

// Si la API no contesta en este tiempo, dejamos de esperar
const TIMEOUT_MS = 5000;

type QueryValue = string | number | boolean | undefined;

/** Construye la dirección completa: /catalog/products/ + filtros + idioma. */
export function buildApiUrl(
  path: string,
  locale: string,
  query: Record<string, QueryValue> = {},
): string {
  const url = new URL(`${API_URL}${path}`);
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined) {
      url.searchParams.set(key, String(value));
    }
  }
  // El idioma siempre va en la dirección: así cada idioma se guarda en caché aparte
  url.searchParams.set("lang", locale);
  return url.toString();
}

/** Pide datos a la API. Devuelve null si algo sale mal. */
export async function apiGet<T>(
  path: string,
  locale: string,
  query: Record<string, QueryValue> = {},
): Promise<T | null> {
  const url = buildApiUrl(path, locale, query);
  try {
    const response = await fetch(url, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) {
      console.error(`[api] ${response.status} en ${url}`);
      return null;
    }
    return (await response.json()) as T;
  } catch (error) {
    console.error(`[api] No se pudo conectar con ${url} (${describeError(error)})`);
    return null;
  }
}

/** Explica un error en una línea: "ECONNREFUSED", "TimeoutError"... */
function describeError(error: unknown): string {
  if (error instanceof Error) {
    const cause = error.cause as { code?: string } | undefined;
    return cause?.code ?? error.name;
  }
  return String(error);
}
