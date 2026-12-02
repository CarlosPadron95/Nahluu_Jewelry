import { afterEach, describe, expect, it, vi } from "vitest";

import { API_URL, apiGet, buildApiUrl } from "./api-client";

describe("buildApiUrl", () => {
  it("añade los filtros y el idioma", () => {
    const url = buildApiUrl("/catalog/products/", "en", { category: "collares", page_size: 1 });

    expect(url).toBe(`${API_URL}/catalog/products/?category=collares&page_size=1&lang=en`);
  });

  it("ignora los filtros sin valor", () => {
    const url = buildApiUrl("/catalog/products/", "es", { category: undefined });

    expect(url).toBe(`${API_URL}/catalog/products/?lang=es`);
  });
});

describe("apiGet", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("devuelve los datos de la API", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json([{ slug: "collares" }])));

    const data = await apiGet<{ slug: string }[]>("/catalog/categories/", "es");

    expect(data).toEqual([{ slug: "collares" }]);
  });

  it("si la API responde con error, devuelve null en vez de romper la página", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("", { status: 500 })));

    expect(await apiGet("/catalog/categories/", "es")).toBeNull();
  });

  it("si la API está apagada, devuelve null en vez de romper la página", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("fetch failed")));

    expect(await apiGet("/catalog/categories/", "es")).toBeNull();
  });
});
