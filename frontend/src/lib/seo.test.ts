import { describe, expect, it, vi } from "vitest";

import { productJsonLd, toJsonLdScript } from "./seo";
import type { ProductDetail } from "./types";

vi.mock("@/i18n/navigation", () => import("@/test/mock-navigation"));

function makeProduct(fields: Partial<ProductDetail> = {}): ProductDetail {
  return {
    slug: "collar-marea",
    name: "Collar Marea",
    price_cents: 4550,
    currency: "EUR",
    category: { slug: "collares", name: "Collares" },
    collection: null,
    image: null,
    hover_image: null,
    is_new: false,
    is_low_stock: false,
    is_sold_out: false,
    description: "Un collar fino.",
    details: [],
    images: [{ url: "https://example.com/collar.webp", width: 900, height: 1200, alt: "" }],
    related: [],
    ...fields,
  };
}

const url = "https://nahluu.com/es/producto/collar-marea";

describe("productJsonLd", () => {
  it("lleva nombre, fotos, marca y el precio con punto (45.50)", () => {
    const data = productJsonLd(makeProduct(), url);

    expect(data).toMatchObject({
      "@type": "Product",
      name: "Collar Marea",
      image: ["https://example.com/collar.webp"],
      brand: { name: "Nahluu Jewelry" },
      offers: { url, price: "45.50", priceCurrency: "EUR" },
    });
  });

  it.each([
    [{}, "https://schema.org/InStock"],
    [{ is_low_stock: true }, "https://schema.org/LimitedAvailability"],
    [{ is_low_stock: true, is_sold_out: true }, "https://schema.org/OutOfStock"],
  ])("con %o, la disponibilidad es %s", (fields, availability) => {
    expect(productJsonLd(makeProduct(fields), url).offers.availability).toBe(availability);
  });
});

describe("toJsonLdScript", () => {
  it("un nombre con </script> no puede cerrar la etiqueta", () => {
    const text = toJsonLdScript({ name: "</script><script>alert(1)</script>" });

    expect(text).not.toContain("</script>");
    expect(JSON.parse(text)).toEqual({ name: "</script><script>alert(1)</script>" });
  });
});
