import { beforeEach, describe, expect, it, vi } from "vitest";

import { apiFetch, apiGet } from "./api-client";
import { getCatalogProducts, getProduct, getSearchShortcuts } from "./catalog";
import type { Category, Page, ProductCard } from "./types";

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

describe("getCatalogProducts con búsqueda", () => {
  beforeEach(() => {
    mockedApiGet.mockReset();
  });

  it("manda lo buscado a la API como ?q=", async () => {
    mockedApiGet.mockResolvedValue(fakePage(0, []));

    await getCatalogProducts("es", { search: "concha", sort: "featured" }, 1);

    expect(mockedApiGet).toHaveBeenCalledWith(
      "/catalog/products/",
      "es",
      expect.objectContaining({ q: "concha" }),
    );
  });
});

describe("getSearchShortcuts", () => {
  beforeEach(() => {
    mockedApiGet.mockReset();
  });

  /** Una pieza de mentira con su foto. */
  function piece(slug: string) {
    return {
      slug,
      image: { url: `https://example.com/${slug}.webp`, width: 1, height: 1, alt: "" },
    };
  }

  it("una foto por categoría con piezas, y para «Ver todo» una que no se repita", async () => {
    const categories: Category[] = [
      { slug: "collares", name: "Collares", product_count: 3 },
      { slug: "pendientes", name: "Pendientes", product_count: 2 },
      { slug: "anillos", name: "Anillos", product_count: 0 },
    ];
    mockedApiGet.mockImplementation(async (path, _locale, query) => {
      if (path === "/catalog/categories/") return categories;
      if (query?.category === "collares")
        return { ...fakePage(3, []), results: [piece("collar-a")] };
      if (query?.category === "pendientes")
        return { ...fakePage(2, []), results: [piece("pendiente-a")] };
      // Las 4 más destacadas: la primera ya sale en «Collares»
      return { ...fakePage(5, []), results: [piece("collar-a"), piece("pendiente-b")] };
    });

    const shortcuts = await getSearchShortcuts("es");

    expect(shortcuts.allImage?.url).toBe("https://example.com/pendiente-b.webp");
    // «Anillos» no tiene piezas: no sale
    expect(shortcuts.categories).toEqual([
      { slug: "collares", name: "Collares", image: piece("collar-a").image },
      { slug: "pendientes", name: "Pendientes", image: piece("pendiente-a").image },
    ]);
  });

  it("si la API no responde, tarjetas sin foto (y sin categorías)", async () => {
    mockedApiGet.mockResolvedValue(null);

    expect(await getSearchShortcuts("es")).toEqual({ allImage: null, categories: [] });
  });
});
