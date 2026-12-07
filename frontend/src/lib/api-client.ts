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

/**
 * Resultado de pedir algo a la API:
 * - "ok": aquí están los datos
 * - "not-found": la API responde, pero eso no existe (404), por ejemplo una pieza borrada
 * - "error": la API no responde o falla
 */
export type ApiResult<T> =
  { status: "ok"; data: T } | { status: "not-found" } | { status: "error" };

/** Pide datos a la API y dice qué ha pasado (sin romper nunca la página). */
export async function apiFetch<T>(
  path: string,
  locale: string,
  query: Record<string, QueryValue> = {},
): Promise<ApiResult<T>> {
  const url = buildApiUrl(path, locale, query);
  try {
    const response = await fetch(url, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (response.status === 404) {
      return { status: "not-found" };
    }
    if (!response.ok) {
      console.error(`[api] ${response.status} en ${url}`);
      return { status: "error" };
    }
    return { status: "ok", data: (await response.json()) as T };
  } catch (error) {
    console.error(`[api] No se pudo conectar con ${url} (${describeError(error)})`);
    return { status: "error" };
  }
}

/** Pide datos a la API. Devuelve null si algo sale mal (o si no existe). */
export async function apiGet<T>(
  path: string,
  locale: string,
  query: Record<string, QueryValue> = {},
): Promise<T | null> {
  const result = await apiFetch<T>(path, locale, query);
  return result.status === "ok" ? result.data : null;
}

/** Explica un error en una línea: "ECONNREFUSED", "TimeoutError"... */
function describeError(error: unknown): string {
  if (error instanceof Error) {
    const cause = error.cause as { code?: string } | undefined;
    return cause?.code ?? error.name;
  }
  return String(error);
}
