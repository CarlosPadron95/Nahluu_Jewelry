// Versión de prueba de "@/i18n/navigation".
//
// En los tests no hay servidor de Next.js, así que sustituimos el Link de
// next-intl por un <a> normal. Se usa así en cada test:
//   vi.mock("@/i18n/navigation", () => import("@/test/mock-navigation"));
import type { AnchorHTMLAttributes, ReactNode } from "react";

import { hrefToString } from "./utils";

type LinkProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> & {
  href: Parameters<typeof hrefToString>[0];
  locale?: string;
  // Opciones del Link de Next.js que un <a> normal no entiende: las quitamos
  scroll?: boolean;
  prefetch?: boolean | null;
  children?: ReactNode;
};

// eslint-disable-next-line @typescript-eslint/no-unused-vars -- scroll y prefetch se quitan a propósito
export function Link({ href, locale, scroll, prefetch, children, ...rest }: LinkProps) {
  const path = hrefToString(href);
  return (
    <a href={locale ? `/${locale}${path === "/" ? "" : path}` : path} {...rest}>
      {children}
    </a>
  );
}

export const usePathname = () => "/";
export const useRouter = () => ({ push: () => {}, replace: () => {} });
