"use client";

// La cesta, disponible para cualquier parte de la web.
//
// CartProvider envuelve toda la tienda (ver app/[locale]/layout.tsx).
// Los componentes usan:
//   useCartCount() → el numerito de la bolsa
//   useAddToCart() → la función para añadir una pieza
//
// Los datos se guardan en el navegador (ver lib/cart-store.ts).
// En la fase 4 se añadirán la cesta lateral y la página de la cesta.
import { createContext, useContext, useMemo, useSyncExternalStore, type ReactNode } from "react";

import {
  addToCart,
  countItems,
  getCartSnapshot,
  getServerCartSnapshot,
  subscribeToCart,
  type CartItem,
} from "@/lib/cart-store";

export type CartValue = {
  items: CartItem[];
  // Número total de piezas en la cesta
  count: number;
  // addItem("collar-marea") añade una; addItem("collar-marea", 3) añade tres
  addItem: (slug: string, quantity?: number) => void;
};

// Valor por defecto: una cesta vacía que no hace nada (por ejemplo, en los tests)
export const CartContext = createContext<CartValue>({
  items: [],
  count: 0,
  addItem: () => {},
});

export function CartProvider({ children }: { children: ReactNode }) {
  // En el servidor la cesta está vacía; en el navegador se lee de localStorage
  const items = useSyncExternalStore(subscribeToCart, getCartSnapshot, getServerCartSnapshot);

  // useMemo: el valor solo cambia cuando cambia la cesta
  const value = useMemo(() => ({ items, count: countItems(items), addItem: addToCart }), [items]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

/** Número de piezas que hay en la cesta. */
export function useCartCount(): number {
  return useContext(CartContext).count;
}

/** Función para añadir a la cesta: addItem("collar-marea") o addItem("collar-marea", 2). */
export function useAddToCart(): (slug: string, quantity?: number) => void {
  return useContext(CartContext).addItem;
}
