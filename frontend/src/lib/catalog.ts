// Datos del catálogo que usan las páginas (categorías, colecciones, productos).
//
// "use cache" guarda la respuesta unos minutos: así no se llama a la API
// en cada visita y la web va mucho más rápida. Si Andrea cambia algo
// en el panel, la web lo muestra como mucho unos minutos después.
import { cacheLife, cacheTag } from "next/cache";

import { apiFetch, apiGet, type ApiResult } from "./api-client";
import { API_ORDERING, PRODUCTS_PER_PAGE, isValidSlug, type SortOption } from "./catalog-params";
import type { Category, Collection, Page, Photo, ProductCard, ProductDetail } from "./types";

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

/** Qué piezas quiere ver el cliente en la tienda o en una colección. */
export type ProductFilters = {
  // Lo que se ha escrito en el buscador
  search?: string;
  category?: string;
  collection?: string;
  featuredOnly?: boolean;
  sort: SortOption;
};

/** Una tanda de 12 piezas (cada tanda se guarda en caché por separado). */
async function getProductPage(
  locale: string,
  filters: ProductFilters,
  page: number,
): Promise<Page<ProductCard> | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("catalog");
  return apiGet<Page<ProductCard>>("/catalog/products/", locale, {
    q: filters.search,
    category: filters.category,
    collection: filters.collection,
    featured: filters.featuredOnly ? "true" : undefined,
    ordering: API_ORDERING[filters.sort],
    page,
    page_size: PRODUCTS_PER_PAGE,
  });
}

export type CatalogProducts = {
  products: ProductCard[];
  // Cuántas piezas hay en total con estos filtros
  total: number;
};

/**
 * Las piezas de la tienda o de una colección.
 *
 * Con «Ver más piezas» la dirección lleva ?page=2, 3...: entonces traemos
 * todas las tandas hasta esa (la 1, la 2 y la 3), para que se vean juntas.
 * Devuelve null si la API no responde.
 */
export async function getCatalogProducts(
  locale: string,
  filters: ProductFilters,
  pages: number,
): Promise<CatalogProducts | null> {
  const firstPage = await getProductPage(locale, filters, 1);
  if (!firstPage) return null;

  // Nunca pedimos tandas que no existen (la API respondería 404)
  const lastPage = Math.max(1, Math.ceil(firstPage.count / PRODUCTS_PER_PAGE));
  const pagesToShow = Math.min(pages, lastPage);

  // Las demás tandas, todas a la vez (no una detrás de otra)
  const otherPages = await Promise.all(
    Array.from({ length: pagesToShow - 1 }, (_, index) =>
      getProductPage(locale, filters, index + 2),
    ),
  );

  const products = [firstPage, ...otherPages].flatMap((page) => page?.results ?? []);
  return { products, total: firstPage.count };
}

/**
 * Ficha completa de una pieza.
 * Distingue «no existe» (para enseñar la página 404) de «la API no responde».
 */
export async function getProduct(locale: string, slug: string): Promise<ApiResult<ProductDetail>> {
  "use cache";
  cacheLife("minutes");
  cacheTag("catalog");

  // Una dirección con símbolos raros no puede ser una pieza: ni preguntamos a la API
  if (!isValidSlug(slug)) {
    return { status: "not-found" };
  }
  return apiFetch<ProductDetail>(`/catalog/products/${slug}/`, locale);
}

/** Tarjetas del buscador: «Ver todo» y una por categoría, cada una con su foto. */
export type SearchShortcuts = {
  allImage: Photo | null;
  categories: { slug: string; name: string; image: Photo | null }[];
};

/**
 * Las fotos de las tarjetas del buscador salen solas del catálogo:
 * - Cada categoría: la foto de su pieza más destacada.
 * - «Ver todo»: una pieza destacada que no salga ya en otra tarjeta.
 * Así se actualizan cuando Andrea cambia las piezas, sin subir fotos aparte.
 */
export async function getSearchShortcuts(locale: string): Promise<SearchShortcuts> {
  "use cache";
  cacheLife("minutes");
  cacheTag("catalog");

  // Solo las categorías con alguna pieza a la venta
  const categories = (await getCategories(locale)).filter((category) => category.product_count > 0);

  const [firstOfEach, topPieces] = await Promise.all([
    Promise.all(
      categories.map((category) =>
        apiGet<Page<ProductCard>>("/catalog/products/", locale, {
          category: category.slug,
          ordering: API_ORDERING.featured,
          page_size: 1,
        }),
      ),
    ),
    apiGet<Page<ProductCard>>("/catalog/products/", locale, {
      ordering: API_ORDERING.featured,
      page_size: 4,
    }),
  ]);

  const firstPieces = firstOfEach.map((page) => page?.results[0]);
  const usedSlugs = new Set(firstPieces.map((piece) => piece?.slug));
  const allPiece =
    topPieces?.results.find((piece) => !usedSlugs.has(piece.slug)) ?? topPieces?.results[0];

  return {
    allImage: allPiece?.image ?? null,
    categories: categories.map((category, index) => ({
      slug: category.slug,
      name: category.name,
      image: firstPieces[index]?.image ?? null,
    })),
  };
}
