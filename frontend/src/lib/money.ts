// Precios: la API los envía en céntimos (4550 = 45,50 €) y aquí se escriben bonitos.
//
// Español: 45,50 €  ·  39 €
// Inglés:  €45.50   ·  €39
// Si el precio es redondo, sin decimales (como en el diseño).

// Formato de número de cada idioma de la tienda
const NUMBER_LOCALES: Record<string, string> = {
  es: "es-ES",
  en: "en-IE", // inglés de la zona euro: el símbolo € va delante
};

export function formatPrice(cents: number, locale: string, currency = "EUR"): string {
  const isRound = cents % 100 === 0;
  return new Intl.NumberFormat(NUMBER_LOCALES[locale] ?? locale, {
    style: "currency",
    currency,
    minimumFractionDigits: isRound ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(cents / 100);
}
