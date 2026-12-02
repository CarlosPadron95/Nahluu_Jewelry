// Página 404 para direcciones que no llevan idioma (casi nunca se ve:
// el proxy manda a /es o /en casi todas las visitas).
import Link from "next/link";

import { cormorant, jost } from "@/fonts";

import "./globals.css";

export default function GlobalNotFound() {
  return (
    <html lang="es" className={`${cormorant.variable} ${jost.variable}`}>
      <body>
        <main style={{ padding: "120px 18px", textAlign: "center" }}>
          <h1 style={{ fontSize: 40, marginBottom: 24 }}>404</h1>
          <p>
            <Link href="/es">Volver a la tienda</Link> · <Link href="/en">Back to the shop</Link>
          </p>
        </main>
      </body>
    </html>
  );
}
