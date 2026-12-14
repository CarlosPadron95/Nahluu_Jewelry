// Ayudas para los tests de componentes.
import { render } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import type { ReactElement } from "react";

import { CartContext, type CartValue } from "@/components/cart/cart-context";
import en from "@/messages/en.json";
import es from "@/messages/es.json";

type Options = {
  locale?: "es" | "en";
  cartCount?: number;
  // Función que se llama al añadir a la cesta (en los tests, un vi.fn())
  addItem?: (slug: string, quantity?: number) => void;
  // Cualquier otra parte de la cesta (por ejemplo, openCart: vi.fn())
  cart?: Partial<CartValue>;
};

/** Pinta un componente con los textos de la tienda y una cesta de prueba. */
export function renderWithProviders(ui: ReactElement, options: Options = {}) {
  const { locale = "es", cartCount = 0, addItem = () => {}, cart = {} } = options;
  const messages = locale === "es" ? es : en;

  // Una cesta de prueba que no hace nada, salvo lo que pida cada test
  const cartValue: CartValue = {
    items: [],
    count: cartCount,
    addItem,
    setQuantity: () => {},
    removeItem: () => {},
    isOpen: false,
    openCart: () => {},
    closeCart: () => {},
    ...cart,
  };

  return render(
    <NextIntlClientProvider locale={locale} messages={messages}>
      <CartContext.Provider value={cartValue}>{ui}</CartContext.Provider>
    </NextIntlClientProvider>,
  );
}

type Href =
  | string
  | {
      pathname: string;
      params?: Record<string, string>;
      query?: Record<string, string>;
    };

/** Convierte el href de nuestro Link en una dirección normal: /tienda/[category] → /tienda/collares */
export function hrefToString(href: Href): string {
  if (typeof href === "string") return href;
  let path = href.pathname;
  for (const [key, value] of Object.entries(href.params ?? {})) {
    path = path.replace(`[${key}]`, value);
  }
  const query = new URLSearchParams(href.query ?? {}).toString();
  return query ? `${path}?${query}` : path;
}
