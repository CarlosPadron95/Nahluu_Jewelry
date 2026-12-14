"use client";

// ¿La página ya está funcionando en el navegador?
//
// Lo que se guarda en el navegador (como la cesta) no existe en el servidor.
// Mientras la página llega y se pone en marcha, esto devuelve false; después, true.
// Sirve para no enseñar «Tu cesta está vacía» antes de haber mirado la cesta de verdad.
import { useSyncExternalStore } from "react";

// No hay nada a lo que suscribirse: el valor solo cambia una vez, al arrancar
function subscribe() {
  return () => {};
}

export function useHydrated(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => true, // en el navegador
    () => false, // en el servidor y mientras arranca
  );
}
