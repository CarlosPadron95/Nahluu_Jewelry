// Versiones de Link, redirect, usePathname... que ya saben de idiomas.
//
// Usa SIEMPRE estas en vez de las de "next/link" o "next/navigation":
// <Link href="/tienda"> lleva a /es/tienda o a /en/shop según el idioma activo.
import { createNavigation } from "next-intl/navigation";

import { routing } from "./routing";

export const { Link, redirect, usePathname, useRouter, getPathname } = createNavigation(routing);
