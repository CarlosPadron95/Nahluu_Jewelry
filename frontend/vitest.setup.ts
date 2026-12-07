// Se ejecuta antes de cada archivo de tests.
import "@testing-library/jest-dom/vitest";

import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

// Después de cada test, borra lo que se pintó para que no afecte al siguiente
afterEach(() => {
  cleanup();
});

// jsdom no tiene matchMedia (los paneles lo usan para saber el ancho de la pantalla).
// En los tests, esta versión de prueba responde siempre «no» (como una pantalla de móvil).
if (typeof window.matchMedia !== "function") {
  window.matchMedia = (query: string) =>
    ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    }) as MediaQueryList;
}

// jsdom tampoco tiene IntersectionObserver (la barra fija de la ficha lo usa para saber
// si el botón «Añadir al carrito» se ve). En los tests, no avisa de nada.
if (typeof window.IntersectionObserver !== "function") {
  window.IntersectionObserver = class {
    readonly root = null;
    readonly rootMargin = "";
    readonly thresholds = [];
    observe() {}
    unobserve() {}
    disconnect() {}
    takeRecords() {
      return [];
    }
  } as unknown as typeof IntersectionObserver;
}
