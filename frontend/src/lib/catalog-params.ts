// Filtros, orden y «Ver más piezas» de la tienda.
//
// Todo va en la dirección de la página, por ejemplo:
//   /es/tienda/collares?sort=price-asc&page=2
//   /es/colecciones/oceano?category=pendientes
//
// Así cada vista se puede compartir, el botón «atrás» del navegador funciona
// y Google ve enlaces normales (no hace falta JavaScript para filtrar).

// Cuántas piezas trae cada «Ver más piezas» (cuadra con 2, 3 y 4 columnas)
export const PRODUCTS_PER_PAGE = 12;

// Como mucho se enseñan 20 tandas (240 piezas): nadie puede pedir la web entera de golpe
export const MAX_PAGES = 20;

// Órdenes posibles. «featured» es el orden de Andrea en el panel (el normal).
export const SORT_OPTIONS = ["featured", "newest", "price-asc", "price-desc"] as const;
export type SortOption = (typeof SORT_OPTIONS)[number];
export const DEFAULT_SORT: SortOption = "featured";

// Cómo se llama cada orden en la API de Django (?ordering=...)
export const API_ORDERING: Record<SortOption, string> = {
  featured: "featured",
  newest: "newest",
  "price-asc": "price_asc",
  "price-desc": "price_desc",
};

/** Lo que el cliente ha elegido en la página. */
export type CatalogState = {
  sort: SortOption;
  // Solo las piezas destacadas (enlace «Destacadas» del menú)
  featuredOnly: boolean;
  // Cuántas tandas de 12 se ven: 1 = las 12 primeras, 2 = las 24 primeras...
  page: number;
  // Categoría elegida (collares, pendientes...). Sin categoría = todas.
  category?: string;
};

/** Dónde estamos: la tienda (con o sin categoría), una colección o los resultados de búsqueda. */
export type CatalogScope =
  { kind: "shop" } | { kind: "collection"; slug: string } | { kind: "search"; query: string };

// Lo que llega en searchParams: cada valor puede faltar o venir repetido
export type SearchParams = Record<string, string | string[] | undefined>;

// Un slug válido: letras minúsculas, números y guiones (como en la API)
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

// La API no acepta búsquedas de más de 100 letras
export const MAX_SEARCH_LENGTH = 100;

/**
 * Lo que se busca, limpio: sin espacios de sobra y como mucho 100 letras.
 * Vacío ("") si no hay nada que buscar.
 */
export function parseSearchQuery(value: string | string[] | undefined): string {
  return (firstValue(value) ?? "").replace(/\s+/g, " ").trim().slice(0, MAX_SEARCH_LENGTH);
}

/** ¿Parece un slug de verdad («collar-marea»)? Así no mandamos cosas raras a la API. */
export function isValidSlug(value: string): boolean {
  return SLUG_PATTERN.test(value);
}

/** Si un parámetro viene repetido (?sort=a&sort=b), nos quedamos con el primero. */
function firstValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/**
 * Lee la dirección y devuelve lo elegido.
 * Cualquier valor raro se ignora y se usa el valor normal (nunca da error).
 */
export function parseCatalogParams(searchParams: SearchParams): CatalogState {
  const sortParam = firstValue(searchParams.sort);
  const sort = SORT_OPTIONS.find((option) => option === sortParam) ?? DEFAULT_SORT;

  const featuredOnly = firstValue(searchParams.featured) === "true";

  // Solo números enteros a partir de 1, y como mucho MAX_PAGES
  const pageParam = firstValue(searchParams.page) ?? "";
  const pageNumber = /^\d+$/.test(pageParam) ? Number(pageParam) : 1;
  const page = Math.min(Math.max(pageNumber, 1), MAX_PAGES);

  const categoryParam = firstValue(searchParams.category);
  const category = categoryParam && SLUG_PATTERN.test(categoryParam) ? categoryParam : undefined;

  return { sort, featuredOnly, page, category };
}

/**
 * Lo que va después del ? en un enlace.
 * Los valores normales no se escriben: así las direcciones quedan limpias (/tienda y no /tienda?sort=featured&page=1).
 */
export function toQuery(state: Partial<CatalogState>): Record<string, string> {
  const query: Record<string, string> = {};
  if (state.category) query.category = state.category;
  if (state.featuredOnly) query.featured = "true";
  if (state.sort && state.sort !== DEFAULT_SORT) query.sort = state.sort;
  if (state.page && state.page > 1) query.page = String(state.page);
  return query;
}

// Formas de enlace que entiende el Link de next-intl (con las direcciones traducidas)
export type CatalogHref =
  | { pathname: "/tienda"; query: Record<string, string> }
  | { pathname: "/tienda/[category]"; params: { category: string }; query: Record<string, string> }
  | { pathname: "/colecciones/[slug]"; params: { slug: string }; query: Record<string, string> }
  | { pathname: "/buscar"; query: Record<string, string> };

/**
 * Enlace a una vista de la tienda.
 * - En la tienda, la categoría va en la ruta: /tienda/collares
 * - En una colección, va detrás del ?: /colecciones/oceano?category=collares
 * - En la búsqueda, también, junto a lo que se busca: /buscar?q=concha&category=collares
 */
export function catalogHref(scope: CatalogScope, state: CatalogState): CatalogHref {
  if (scope.kind === "search") {
    return { pathname: "/buscar", query: { q: scope.query, ...toQuery(state) } };
  }

  if (scope.kind === "collection") {
    return {
      pathname: "/colecciones/[slug]",
      params: { slug: scope.slug },
      query: toQuery(state),
    };
  }

  const { category, ...rest } = state;
  const query = toQuery(rest);
  if (category) {
    return { pathname: "/tienda/[category]", params: { category }, query };
  }
  return { pathname: "/tienda", query };
}

/** Cambiar el orden: se mantiene el filtro y se vuelve a las 12 primeras piezas. */
export function withSort(state: CatalogState, sort: SortOption): CatalogState {
  return { ...state, sort, page: 1 };
}

/**
 * Cambiar de categoría: se mantiene el orden, se vuelve a las 12 primeras
 * y se quita «solo destacadas» (al elegir Collares se ven todos los collares).
 */
export function withCategory(state: CatalogState, category: string | undefined): CatalogState {
  return { ...state, category, featuredOnly: false, page: 1 };
}

/** «Ver más piezas»: una tanda más. */
export function withNextPage(state: CatalogState): CatalogState {
  return { ...state, page: Math.min(state.page + 1, MAX_PAGES) };
}
