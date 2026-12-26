"use client";

// Pide a la API la cesta comprobada mientras la cesta está a la vista.
//
// - Cada vez que cambia la cesta, se vuelve a comprobar. Si se pulsa + varias veces
//   seguidas, se espera un momento y se manda una sola petición.
// - Si la cesta cambia mientras esperamos una respuesta, esa respuesta ya no vale:
//   se cancela y solo cuenta la última.
// - Si la API quita piezas (agotadas o retiradas) o baja unidades, se corrige
//   también la cesta del navegador y se guarda un aviso para el cliente.
import { useLocale } from "next-intl";
import { useEffect, useRef, useState } from "react";

import { checkCart } from "@/lib/cart-api";
import type { CheckedCart } from "@/lib/types";

import { useCart } from "./cart-context";

// Espera antes de comprobar un cambio de unidades (por si llegan varios seguidos)
const DEBOUNCE_MS = 250;

// Avisos que se enseñan arriba de la cesta
export type CartNotice =
  { kind: "sold_out"; name: string } | { kind: "unavailable" } | { kind: "reduced"; name: string };

export type CheckedCartState =
  // Cesta vacía: no hace falta preguntar a la API
  | { status: "empty" }
  // Todavía no ha llegado ninguna respuesta
  | { status: "loading" }
  // La API no responde
  | { status: "error" }
  // Ya hay datos (updating: se está comprobando un cambio)
  | { status: "ready"; checked: CheckedCart; updating: boolean };

/**
 * active: true mientras se ve la cesta (cesta lateral, página de la cesta o de pago).
 * destination: en la página de pago, a dónde se envía; así la API calcula el envío.
 */
export function useCheckedCart(active: boolean, destination?: string) {
  const { items, setQuantity, removeItem } = useCart();
  const locale = useLocale();

  // Texto que identifica la cesta actual: cambia con cualquier pieza o unidad
  // (el destino también cuenta: con otro destino, cambia el envío)
  const itemsKey = JSON.stringify({ items, destination });

  // Última respuesta: para qué cesta era y qué dijo (checked null = error)
  const [answer, setAnswer] = useState<{ key: string; checked: CheckedCart | null } | null>(null);
  // Última respuesta buena: se sigue enseñando mientras llega la siguiente
  const [lastChecked, setLastChecked] = useState<CheckedCart | null>(null);
  const [notices, setNotices] = useState<CartNotice[]>([]);
  // Sube con el botón «Reintentar» para volver a pedir la cesta
  const [attempt, setAttempt] = useState(0);

  // Al cerrar la cesta se borran los avisos
  // (en React se puede ajustar el estado mientras se pinta, comparando con el valor anterior)
  const [wasActive, setWasActive] = useState(active);
  if (active !== wasActive) {
    setWasActive(active);
    if (!active) setNotices([]);
  }

  // Copia de lastChecked para leerla dentro del efecto sin que el efecto dependa de ella
  const lastCheckedRef = useRef<CheckedCart | null>(null);
  useEffect(() => {
    lastCheckedRef.current = lastChecked;
  }, [lastChecked]);

  useEffect(() => {
    if (!active || items.length === 0) return;

    let cancelled = false;
    const controller = new AbortController();
    const key = JSON.stringify({ items, destination });

    // Si hay una pieza que la API aún no conoce (recién añadida), se pregunta ya;
    // si solo cambian unidades, se espera un momento
    const known = lastCheckedRef.current;
    const hasNewPiece =
      !known || items.some((item) => !known.lines.some((line) => line.slug === item.slug));

    const timer = setTimeout(
      async () => {
        const checked = await checkCart(items, locale, controller.signal, destination);
        if (cancelled) return;

        setAnswer({ key, checked });
        if (!checked) return;
        setLastChecked(checked);

        // Lo que la API ha corregido, también se corrige en el navegador
        const newNotices: CartNotice[] = [];
        for (const removed of checked.removed) {
          removeItem(removed.slug);
          newNotices.push(
            removed.reason === "sold_out" && removed.name
              ? { kind: "sold_out", name: removed.name }
              : { kind: "unavailable" },
          );
        }
        for (const line of checked.lines) {
          if (line.was_reduced) {
            setQuantity(line.slug, line.quantity);
            newNotices.push({ kind: "reduced", name: line.name });
          }
        }
        if (newNotices.length > 0) {
          setNotices((current) => addNotices(current, newNotices));
        }
      },
      hasNewPiece ? 0 : DEBOUNCE_MS,
    );

    return () => {
      cancelled = true;
      clearTimeout(timer);
      controller.abort();
    };
  }, [active, items, destination, locale, attempt, setQuantity, removeItem]);

  let state: CheckedCartState;
  if (items.length === 0) {
    state = { status: "empty" };
  } else if (answer?.key === itemsKey && answer.checked === null) {
    state = { status: "error" };
  } else if (!lastChecked) {
    state = { status: "loading" };
  } else {
    state = { status: "ready", checked: lastChecked, updating: answer?.key !== itemsKey };
  }

  return {
    state,
    notices,
    retry: () => setAttempt((current) => current + 1),
  };
}

/** Añade avisos nuevos sin repetir los que ya se ven. */
function addNotices(current: CartNotice[], added: CartNotice[]): CartNotice[] {
  const result = [...current];
  for (const notice of added) {
    const isRepeated = result.some(
      (existing) => JSON.stringify(existing) === JSON.stringify(notice),
    );
    if (!isRepeated) result.push(notice);
  }
  return result;
}
