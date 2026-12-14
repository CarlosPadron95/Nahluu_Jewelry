"use client";

// La cesta, disponible para cualquier parte de la web.
//
// CartProvider envuelve toda la tienda (ver app/[locale]/layout.tsx).
// Los componentes usan:
//   useCartCount() → el numerito de la bolsa
//   useAddToCart() → la función para añadir una pieza
//   useCart()      → todo: piezas, cambiar unidades, quitar y abrir o cerrar la cesta lateral
//
// Las piezas se guardan en el navegador (ver lib/cart-store.ts).
// Si la cesta lateral está abierta o cerrada se guarda aquí, para que la abran
// tanto el icono de la cabecera como los botones «Añadir al carrito».
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";

import {
  addToCart,
  countItems,
  getCartSnapshot,
  getServerCartSnapshot,
  removeFromCart,
  setItemQuantity,
  subscribeToCart,
  type CartItem,
} from "@/lib/cart-store";

// Id de la cesta lateral (el botón de la bolsa lo usa en aria-controls)
export const CART_DRAWER_ID = "cesta-lateral";

export type CartValue = {
  items: CartItem[];
  // Número total de piezas en la cesta
  count: number;
  // addItem("collar-marea") añade una; addItem("collar-marea", 3) añade tres
  addItem: (slug: string, quantity?: number) => void;
  // Botones − y + de la cesta (con 0, la pieza se quita)
  setQuantity: (slug: string, quantity: number) => void;
  removeItem: (slug: string) => void;
  // --- Cesta lateral ---
  isOpen: boolean;
  // opener: el botón que la abre (al cerrarla, el foco vuelve a él)
  openCart: (opener?: HTMLElement | null) => void;
  // returnFocus: false al ir a otra página desde la cesta
  closeCart: (options?: { returnFocus?: boolean }) => void;
};

// Valor por defecto: una cesta vacía que no hace nada (por ejemplo, en los tests)
export const CartContext = createContext<CartValue>({
  items: [],
  count: 0,
  addItem: () => {},
  setQuantity: () => {},
  removeItem: () => {},
  isOpen: false,
  openCart: () => {},
  closeCart: () => {},
});

export function CartProvider({ children }: { children: ReactNode }) {
  // En el servidor la cesta está vacía; en el navegador se lee de localStorage
  const items = useSyncExternalStore(subscribeToCart, getCartSnapshot, getServerCartSnapshot);

  const [isOpen, setIsOpen] = useState(false);
  // El botón que abrió la cesta lateral
  const openerRef = useRef<HTMLElement | null>(null);

  const openCart = useCallback((opener?: HTMLElement | null) => {
    openerRef.current = opener ?? null;
    setIsOpen(true);
  }, []);

  const closeCart = useCallback(({ returnFocus = true }: { returnFocus?: boolean } = {}) => {
    setIsOpen(false);
    if (returnFocus) openerRef.current?.focus();
  }, []);

  // useMemo: el valor solo cambia cuando cambia la cesta o se abre/cierra
  const value = useMemo(
    () => ({
      items,
      count: countItems(items),
      addItem: addToCart,
      setQuantity: setItemQuantity,
      removeItem: removeFromCart,
      isOpen,
      openCart,
      closeCart,
    }),
    [items, isOpen, openCart, closeCart],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

/** Todo lo de la cesta: piezas, cambiar unidades, quitar y abrir o cerrar la cesta lateral. */
export function useCart(): CartValue {
  return useContext(CartContext);
}

/** Número de piezas que hay en la cesta. */
export function useCartCount(): number {
  return useContext(CartContext).count;
}

/** Función para añadir a la cesta: addItem("collar-marea") o addItem("collar-marea", 2). */
export function useAddToCart(): (slug: string, quantity?: number) => void {
  return useContext(CartContext).addItem;
}
