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
