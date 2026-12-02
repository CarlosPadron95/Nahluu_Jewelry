// Para cada visita, next-intl pregunta aquí qué idioma usar y qué textos cargar.
import { hasLocale } from "next-intl";
import { getRequestConfig } from "next-intl/server";

import { routing } from "./routing";

export default getRequestConfig(async ({ requestLocale }) => {
  // El idioma viene de la dirección (/es o /en)
  const requested = await requestLocale;
  const locale = hasLocale(routing.locales, requested) ? requested : routing.defaultLocale;

  return {
    locale,
    // Solo se cargan los textos del idioma que toca
    messages: (await import(`../messages/${locale}.json`)).default,
  };
});
