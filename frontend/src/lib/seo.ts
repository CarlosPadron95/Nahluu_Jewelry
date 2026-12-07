// Ayudas para Google:
// - La dirección principal de cada página y su versión en el otro idioma.
// - Los datos de una pieza (precio, stock, fotos) para la ficha de producto.
//
// Ejemplo para la tienda en español:
//   canonical: /es/tienda
//   languages: { es: /es/tienda, en: /en/shop, x-default: /es/tienda }
//
// Así Google no cuenta /es/tienda?sort=newest como otra página distinta,
// y sabe que /en/shop es la misma página en inglés.
import type { Metadata } from "next";

import { siteConfig } from "@/config/site";
import { getPathname } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import type { ProductDetail } from "@/lib/types";

type Href = Parameters<typeof getPathname>[0]["href"];

export function pageAlternates(locale: string, href: Href): Metadata["alternates"] {
  const languages: Record<string, string> = {};
  for (const language of routing.locales) {
    languages[language] = getPathname({ locale: language, href });
  }

  return {
    canonical: getPathname({ locale, href }),
    languages: { ...languages, "x-default": languages[routing.defaultLocale] },
  };
}

/**
 * Datos de una pieza para Google (schema.org/Product): nombre, fotos, precio y stock.
 * Con esto, Google puede enseñar el precio y si queda stock en los resultados.
 */
export function productJsonLd(product: ProductDetail, url: string) {
  const availability = product.is_sold_out
    ? "https://schema.org/OutOfStock"
    : product.is_low_stock
      ? "https://schema.org/LimitedAvailability"
      : "https://schema.org/InStock";

  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description || undefined,
    image: product.images.map((image) => image.url),
    sku: product.slug,
    category: product.category.name,
    brand: { "@type": "Brand", name: siteConfig.name },
    offers: {
      "@type": "Offer",
      url,
      // Google quiere el precio en euros con punto: 45.50
      price: (product.price_cents / 100).toFixed(2),
      priceCurrency: product.currency,
      availability,
      itemCondition: "https://schema.org/NewCondition",
    },
  };
}

/**
 * Convierte los datos a texto para meterlos en un <script>.
 * Cambiamos «<» por su código: así un nombre con «</script>» no puede romper la página.
 */
export function toJsonLdScript(data: object): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
