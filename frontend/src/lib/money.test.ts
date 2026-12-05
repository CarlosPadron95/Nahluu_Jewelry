import { describe, expect, it } from "vitest";

import { formatPrice } from "./money";

// Intl separa el número y el € con un espacio especial (que no se parte);
// para comparar, lo cambiamos por un espacio normal.
const normal = (text: string) => text.replace(/\s/g, " ");

describe("formatPrice", () => {
  it("en español, el € va detrás y los decimales con coma", () => {
    expect(normal(formatPrice(4550, "es"))).toBe("45,50 €");
  });

  it("si el precio es redondo, no lleva decimales", () => {
    expect(normal(formatPrice(3900, "es"))).toBe("39 €");
    expect(formatPrice(3900, "en")).toBe("€39");
  });

  it("en inglés, el € va delante y los decimales con punto", () => {
    expect(formatPrice(4550, "en")).toBe("€45.50");
  });

  it("los céntimos sueltos no se pierden", () => {
    expect(normal(formatPrice(5, "es"))).toBe("0,05 €");
  });
});
