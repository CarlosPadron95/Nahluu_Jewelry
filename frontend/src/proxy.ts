// El "proxy" (antes llamado middleware) se ejecuta antes de cada página.
//
// next-intl lo usa para el idioma:
// - Quien entra en "/" va a /es o a /en según el idioma de su navegador.
// - Quien entra en /en/tienda va a /en/shop (la dirección correcta en inglés).
import createMiddleware from "next-intl/middleware";

import { routing } from "./i18n/routing";

export default createMiddleware(routing);

export const config = {
  // Se aplica a todo menos a la API, los archivos internos de Next.js
  // y los archivos con extensión (imágenes, favicon, robots.txt...)
  matcher: "/((?!api|_next|_vercel|.*\\..*).*)",
};
