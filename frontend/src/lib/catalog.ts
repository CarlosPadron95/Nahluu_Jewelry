// Datos del catálogo que usan las páginas (categorías, colecciones, productos).
//
// "use cache" guarda la respuesta unos minutos: así no se llama a la API
// en cada visita y la web va mucho más rápida. Si Andrea cambia algo
// en el panel, la web lo muestra como mucho unos minutos después.
import { cacheLife, cacheTag } from "next/cache";

import { apiGet } from "./api-client";
import type { Category, Collection } from "./types";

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
