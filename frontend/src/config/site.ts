// Datos generales de la tienda que se usan en varias partes de la web.

export const siteConfig = {
  name: "Nahluu Jewelry",

  // Dirección pública de la web (para SEO y para compartir en redes)
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",

  // Perfil de Instagram de la tienda. Mientras esté vacío, el enlace no se muestra.
  instagramUrl: process.env.NEXT_PUBLIC_INSTAGRAM_URL ?? "",
};
