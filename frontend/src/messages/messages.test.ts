// Los textos en español y en inglés tienen que tener exactamente las mismas claves.
// Si alguien añade un texto en un idioma y se olvida del otro, este test falla.
import { describe, expect, it } from "vitest";

import en from "./en.json";
import es from "./es.json";

/** Lista todas las claves: { header: { search } } → ["header.search"] */
function keysOf(messages: object, prefix = ""): string[] {
  return Object.entries(messages).flatMap(([key, value]) => {
    const path = prefix ? `${prefix}.${key}` : key;
    return typeof value === "object" && value !== null ? keysOf(value, path) : [path];
  });
}

describe("textos de la tienda", () => {
  it("español e inglés tienen las mismas claves", () => {
    expect(keysOf(en).sort()).toEqual(keysOf(es).sort());
  });

  it("ningún texto está vacío", () => {
    for (const messages of [es, en]) {
      const empty = keysOf(messages).filter((path) => {
        const value = path
          .split(".")
          .reduce<unknown>((node, key) => (node as Record<string, unknown>)[key], messages);
        return typeof value === "string" && value.trim() === "";
      });
      expect(empty).toEqual([]);
    }
  });
});
