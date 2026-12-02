"use client";

// Datos de la cesta que necesitan otras partes de la web (por ahora, el numerito).
//
// En la fase 4 (la cesta) un "proveedor" rellenará este contexto con las
// piezas reales. Mientras tanto, el valor por defecto es una cesta vacía.
import { createContext, useContext } from "react";

type CartSummary = {
  // Número total de piezas en la cesta
  count: number;
};

export const CartContext = createContext<CartSummary>({ count: 0 });

/** Número de piezas que hay en la cesta. */
export function useCartCount(): number {
  return useContext(CartContext).count;
}
