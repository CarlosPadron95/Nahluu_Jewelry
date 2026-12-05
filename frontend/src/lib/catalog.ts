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

// Cuántas piezas salen en «La colección» de la portada
export const HOME_PRODUCTS_COUNT = 6;

/**
 * Las piezas de la portada: las destacadas que marque Andrea en el panel.
 * Si no hay ninguna destacada, las más nuevas.
 */
export async function getHomeProducts(locale: string): Promise<ProductCard[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("catalog");
  const featured = await apiGet<Page<ProductCard>>("/catalog/products/", locale, {
    featured: "true",
    page_size: HOME_PRODUCTS_COUNT,
  });
  if (featured && featured.results.length > 0) {
    return featured.results;
  }
  const newest = await apiGet<Page<ProductCard>>("/catalog/products/", locale, {
    ordering: "newest",
    page_size: HOME_PRODUCTS_COUNT,
  });
  return newest?.results ?? [];
}
