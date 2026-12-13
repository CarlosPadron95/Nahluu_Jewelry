import { describe, expect, it } from "vitest";

import {
  MAX_PAGES,
  catalogHref,
  parseCatalogParams,
  parseSearchQuery,
  toQuery,
  withCategory,
  withNextPage,
  withSort,
  type CatalogState,
} from "./catalog-params";

const normal: CatalogState = { sort: "featured", featuredOnly: false, page: 1 };

describe("parseCatalogParams", () => {
  it("sin nada en la dirección, usa los valores normales", () => {
    expect(parseCatalogParams({})).toEqual({ ...normal, category: undefined });
  });

  it("lee el orden, las destacadas, la tanda y la categoría", () => {
    expect(
      parseCatalogParams({
        sort: "price-asc",
        featured: "true",
        page: "3",
        category: "collares",
      }),
    ).toEqual({ sort: "price-asc", featuredOnly: true, page: 3, category: "collares" });
  });

  it.each([
    [{ sort: "hackeo" }, "orden desconocido"],
    [{ page: "0" }, "página 0"],
    [{ page: "-2" }, "página negativa"],
    [{ page: "2.5" }, "página con decimales"],
    [{ page: "abc" }, "página que no es un número"],
    [{ featured: "si" }, "destacadas con otro valor"],
    [{ category: "<script>" }, "categoría con símbolos"],
  ])("ignora los valores raros: %o (%s)", (searchParams, description) => {
    expect(parseCatalogParams(searchParams), description).toEqual({
      ...normal,
      category: undefined,
    });
  });

  it(`no pasa de ${MAX_PAGES} tandas`, () => {
    expect(parseCatalogParams({ page: "9999" }).page).toBe(MAX_PAGES);
  });

  it("si un valor viene repetido, usa el primero", () => {
    expect(parseCatalogParams({ sort: ["newest", "price-desc"] }).sort).toBe("newest");
  });
});

describe("toQuery", () => {
  it("no escribe los valores normales (direcciones limpias)", () => {
    expect(toQuery(normal)).toEqual({});
  });

  it("escribe solo lo que cambia", () => {
    expect(toQuery({ ...normal, sort: "newest", page: 2, featuredOnly: true })).toEqual({
      sort: "newest",
      page: "2",
      featured: "true",
    });
  });
});

describe("catalogHref", () => {
  it("en la tienda, la categoría va en la ruta", () => {
    expect(
      catalogHref({ kind: "shop" }, { ...normal, category: "collares", sort: "newest" }),
    ).toEqual({
      pathname: "/tienda/[category]",
      params: { category: "collares" },
      query: { sort: "newest" },
    });
  });

  it("en la tienda sin categoría, va a /tienda", () => {
    expect(catalogHref({ kind: "shop" }, normal)).toEqual({ pathname: "/tienda", query: {} });
  });

  it("en la búsqueda, lo buscado va siempre en la dirección, junto a los filtros", () => {
    expect(
      catalogHref(
        { kind: "search", query: "concha" },
        { ...normal, category: "collares", page: 2 },
      ),
    ).toEqual({
      pathname: "/buscar",
      query: { q: "concha", category: "collares", page: "2" },
    });
  });

  it("en una colección, la categoría va detrás del ?", () => {
    expect(
      catalogHref({ kind: "collection", slug: "oceano" }, { ...normal, category: "pendientes" }),
    ).toEqual({
      pathname: "/colecciones/[slug]",
      params: { slug: "oceano" },
      query: { category: "pendientes" },
    });
  });
});

describe("cambios de vista", () => {
  const viewing: CatalogState = {
    sort: "newest",
    featuredOnly: true,
    page: 3,
    category: "collares",
  };

  it("al cambiar el orden, se vuelve a las 12 primeras y se mantiene el filtro", () => {
    expect(withSort(viewing, "price-asc")).toEqual({ ...viewing, sort: "price-asc", page: 1 });
  });

  it("al cambiar de categoría, se mantiene el orden y se quitan las destacadas", () => {
    expect(withCategory(viewing, "pendientes")).toEqual({
      sort: "newest",
      featuredOnly: false,
      page: 1,
      category: "pendientes",
    });
  });

  it("«Ver más piezas» suma una tanda (sin pasar del máximo)", () => {
    expect(withNextPage(viewing).page).toBe(4);
    expect(withNextPage({ ...viewing, page: MAX_PAGES }).page).toBe(MAX_PAGES);
  });
});

describe("parseSearchQuery", () => {
  it("quita los espacios de sobra", () => {
    expect(parseSearchQuery("   collar    marea  ")).toBe("collar marea");
  });

  it("sin nada buscado, devuelve vacío", () => {
    expect(parseSearchQuery(undefined)).toBe("");
    expect(parseSearchQuery("    ")).toBe("");
  });

  it("si viene repetido, usa el primero; y nunca pasa de 100 letras", () => {
    expect(parseSearchQuery(["concha", "aros"])).toBe("concha");
    expect(parseSearchQuery("a".repeat(250))).toHaveLength(100);
  });
});
