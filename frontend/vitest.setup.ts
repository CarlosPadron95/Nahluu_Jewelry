// Se ejecuta antes de cada archivo de tests.
import "@testing-library/jest-dom/vitest";

import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

// Después de cada test, borra lo que se pintó para que no afecte al siguiente
afterEach(() => {
  cleanup();
});
