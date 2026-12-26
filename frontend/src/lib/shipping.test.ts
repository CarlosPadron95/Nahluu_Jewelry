import { beforeEach, describe, expect, it, vi } from "vitest";

import { apiGet } from "./api-client";
import { getShippingDestinations } from "./shipping";

// Fuera de Next.js no hay caché: cacheLife y cacheTag no hacen nada
vi.mock("next/cache", () => ({ cacheLife: () => {}, cacheTag: () => {} }));
// La API de prueba: cada test decide qué responde
vi.mock("./api-client", () => ({ apiGet: vi.fn() }));

const mockedApiGet = vi.mocked(apiGet);

describe("getShippingDestinations", () => {
  beforeEach(() => {
    mockedApiGet.mockReset();
  });

  it("pide los destinos en el idioma de la página", async () => {
    const destinations = [{ code: "ES-CN", name: "España (Canarias)" }];
    mockedApiGet.mockResolvedValue({ destinations });

    expect(await getShippingDestinations("es")).toEqual(destinations);
    expect(mockedApiGet).toHaveBeenCalledWith("/shipping/destinations/", "es");
  });

  it("si la API no responde, devuelve una lista vacía", async () => {
    mockedApiGet.mockResolvedValue(null);

    expect(await getShippingDestinations("en")).toEqual([]);
  });
});
