// Ayudas para Google: la dirección principal de cada página y su versión en el otro idioma.
//
// Ejemplo para la tienda en español:
//   canonical: /es/tienda
//   languages: { es: /es/tienda, en: /en/shop, x-default: /es/tienda }
//
// Así Google no cuenta /es/tienda?sort=newest como otra página distinta,
// y sabe que /en/shop es la misma página en inglés.
import type { Metadata } from "next";

import { getPathname } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";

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
