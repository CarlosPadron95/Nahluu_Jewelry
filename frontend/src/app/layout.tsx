// Plantilla raíz. No pinta nada: solo deja pasar el contenido.
//
// La plantilla de verdad (con <html lang="es|en">, cabecera y pie) está en
// app/[locale]/layout.tsx, porque necesita saber el idioma de la página.
// Esta existe solo para que funcione app/not-found.tsx.
import type { ReactNode } from "react";

export default function RootLayout({ children }: { children: ReactNode }) {
  return children;
}
