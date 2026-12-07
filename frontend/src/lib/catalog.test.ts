import { beforeEach, describe, expect, it, vi } from "vitest";

import { apiFetch, apiGet } from "./api-client";
import { getCatalogProducts, getProduct } from "./catalog";
import type { Page, ProductCard } from "./types";

// Fuera de Next.js no hay caché: cacheLife y cacheTag no hacen nada
vi.mock("next/cache", () => ({ cacheLife: () => {}, cacheTag: () => {} }));
// La API de prueba: cada test decide qué responde
vi.mock("./api-client", () => ({ apiGet: vi.fn(), apiFetch: vi.fn() }));

const mockedApiGet = vi.mocked(apiGet);
const mockedApiFetch = vi.mocked(apiFetch);

/** Una tanda con piezas de mentira: collar-1, collar-2... */
function fakePage(count: number, slugs: string[]): Page<ProductCard> {
  return {
    count,
    next: null,
    previous: null,
    results: slugs.map((slug) => ({ slug }) as ProductCard),
  };
}

describe("getCatalogProducts", () => {
  beforeEach(() => {
    mockedApiGet.mockReset();
  });

  it("pide la tanda 1 con los filtros y el orden traducidos para la API", async () => {
    mockedApiGet.mockResolvedValue(fakePage(2, ["a", "b"]));

    const result = await getCatalogProducts(
      "es",
      { category: "collares", featuredOnly: true, sort: "price-asc" },
      1,
    );

    expect(result).toEqual({ products: [{ slug: "a" }, { slug: "b" }], total: 2 });
    expect(mockedApiGet).toHaveBeenCalledWith("/catalog/products/", "es", {
      category: "collares",
      collection: undefined,
      featured: "true",
      ordering: "price_asc",
      page: 1,
      page_size: 12,
    });
  });

  it("con «Ver más» (page=3) junta las tandas 1, 2 y 3 en orden", async () => {
    mockedApiGet.mockImplementation(async (_path, _locale, query) => {
      const page = Number(query?.page);
      return fakePage(30, [`pieza-${page}`]);
    });

    const result = await getCatalogProducts("es", { sort: "featured" }, 3);

    expect(result?.products.map((product) => product.slug)).toEqual([
      "pieza-1",
      "pieza-2",
      "pieza-3",
    ]);
    expect(result?.total).toBe(30);
  });

  it("no pide tandas que no existen", async () => {
    // 14 piezas = 2 tandas; aunque la dirección pida 5, solo se piden 2
    mockedApiGet.mockResolvedValue(fakePage(14, ["x"]));

    await getCatalogProducts("es", { sort: "featured" }, 5);

    expect(mockedApiGet).toHaveBeenCalledTimes(2);
  });

  it("si la API no responde, devuelve null", async () => {
    mockedApiGet.mockResolvedValue(null);

    expect(await getCatalogProducts("es", { sort: "featured" }, 1)).toBeNull();
  });
});

describe("getProduct", () => {
  beforeEach(() => {
    mockedApiFetch.mockReset();
  });

  it("pide la ficha de la pieza en el idioma de la página", async () => {
    mockedApiFetch.mockResolvedValue({ status: "not-found" });

    await getProduct("en", "collar-marea");

    expect(mockedApiFetch).toHaveBeenCalledWith("/catalog/products/collar-marea/", "en");
  });

  it("con una dirección rara, responde «no existe» sin preguntar a la API", async () => {
    expect(await getProduct("es", "../admin")).toEqual({ status: "not-found" });
    expect(await getProduct("es", "Collar Marea")).toEqual({ status: "not-found" });
    expect(mockedApiFetch).not.toHaveBeenCalled();
  });
});
