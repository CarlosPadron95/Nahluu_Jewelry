// Datos del catálogo que usan las páginas (categorías, colecciones, productos).
//
// "use cache" guarda la respuesta unos minutos: así no se llama a la API
// en cada visita y la web va mucho más rápida. Si Andrea cambia algo
// en el panel, la web lo muestra como mucho unos minutos después.
import { cacheLife, cacheTag } from "next/cache";

import { apiGet } from "./api-client";
import type { Category, Collection, Page, ProductCard } from "./types";

export async function getCategories(locale: string): Promise<Category[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("catalog");
  return (await apiGet<Category[]>("/catalog/categories/", locale)) ?? [];
}

export async function getCollections(locale: string): Promise<Collection[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("catalog");
  return (await apiGet<Collection[]>("/catalog/collections/", locale)) ?? [];
}

/** La primera pieza de una categoría (para la foto del menú desplegable). */
export async function getFirstProductOfCategory(
  locale: string,
  categorySlug: string,
): Promise<ProductCard | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("catalog");
  const page = await apiGet<Page<ProductCard>>("/catalog/products/", locale, {
    category: categorySlug,
    page_size: 1,
  });
  return page?.results[0] ?? null;
}
