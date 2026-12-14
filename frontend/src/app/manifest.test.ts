import { existsSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import manifest from "./manifest";

describe("manifest (iconos para Android)", () => {
  it("tiene el nombre de la tienda y sus iconos existen en public/", () => {
    const data = manifest();

    expect(data.name).toBe("Nahluu Jewelry");
    expect(data.icons).toHaveLength(2);
    for (const icon of data.icons ?? []) {
      expect(existsSync(path.join(process.cwd(), "public", icon.src))).toBe(true);
    }
  });
});
