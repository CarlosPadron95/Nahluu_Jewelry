// Idiomas y direcciones de la tienda.
//
// Todas las páginas llevan el idioma delante: /es/... y /en/...
// Cada dirección tiene su versión traducida (por ejemplo /es/tienda y /en/shop):
// así Google entiende mejor cada idioma y el cliente ve palabras en su idioma.
import { defineRouting } from "next-intl/routing";

export const routing = defineRouting({
  locales: ["es", "en"],
  defaultLocale: "es",
  localePrefix: "always",

  // Sin cookie de idioma: el idioma va siempre en la dirección (/es o /en).
  // Así la tienda no guarda ninguna cookie por defecto (mejor para el RGPD).
  localeCookie: false,

  // Clave = nombre interno que usamos en el código (en español).
  // Valor = cómo se ve la dirección en cada idioma.
  pathnames: {
    "/": "/",
    "/tienda": { es: "/tienda", en: "/shop" },
    "/tienda/[category]": { es: "/tienda/[category]", en: "/shop/[category]" },
    "/colecciones": { es: "/colecciones", en: "/collections" },
    "/colecciones/[slug]": { es: "/colecciones/[slug]", en: "/collections/[slug]" },
    "/producto/[slug]": { es: "/producto/[slug]", en: "/product/[slug]" },
    "/buscar": { es: "/buscar", en: "/search" },
    "/cesta": { es: "/cesta", en: "/bag" },
    "/pagar": { es: "/pagar", en: "/checkout" },
    "/pedido": { es: "/pedido", en: "/order" },
    "/nuestra-historia": { es: "/nuestra-historia", en: "/our-story" },
    "/cuidados": { es: "/cuidados", en: "/jewelry-care" },
    "/envios": { es: "/envios", en: "/shipping" },
    "/cambios-y-devoluciones": { es: "/cambios-y-devoluciones", en: "/returns" },
    "/preguntas-frecuentes": { es: "/preguntas-frecuentes", en: "/faq" },
    "/contacto": { es: "/contacto", en: "/contact" },
    "/aviso-legal": { es: "/aviso-legal", en: "/legal-notice" },
    "/privacidad": { es: "/privacidad", en: "/privacy" },
    "/cookies": { es: "/cookies", en: "/cookies" },
    "/terminos": { es: "/terminos", en: "/terms" },
  },
});

// Tipo con los idiomas posibles: "es" | "en"
export type Locale = (typeof routing.locales)[number];
