"use client";

// Selector de idioma: «ES · EN».
// Lleva a la MISMA página en el otro idioma (de /es/tienda a /en/shop, por ejemplo).
//
// Para saber cuál es «la misma página», lee la dirección actual. En páginas con partes
// variables (/colecciones/oceano, /producto/collar-marea...) eso solo se sabe en cada
// visita, así que va dentro de <Suspense>: mientras tanto, un instante, se ven los
// mismos «ES · EN» pero llevando a la portada de cada idioma.
//
// También conserva lo que va detrás de «?» (?q=collar en el buscador,
// ?session_id=... en la confirmación del pedido). Eso solo lo sabe el navegador,
// así que va en otro <Suspense> por dentro: hasta entonces, el enlace ya lleva a la
// misma página, solo que sin el «?».
import { useLocale, useTranslations } from "next-intl";
import { useParams, useSearchParams } from "next/navigation";
import { Suspense } from "react";

import { Link, usePathname } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";

import styles from "./LanguageSwitcher.module.css";

type Props = {
  className?: string;
  // "short" = ES · EN (cabecera) | "long" = Español · English (menú del móvil)
  variant?: "short" | "long";
};

// Adónde lleva cada idioma: la página actual (con sus partes variables) o la portada
type Target = {
  pathname: string;
  params?: Record<string, string | string[] | undefined>;
  query?: Record<string, string>;
};

export default function LanguageSwitcher(props: Props) {
  return (
    <Suspense fallback={<SwitcherList {...props} target={{ pathname: "/" }} />}>
      <CurrentPageSwitcher {...props} />
    </Suspense>
  );
}

/** El selector que lleva a la página actual en el otro idioma. */
function CurrentPageSwitcher(props: Props) {
  // Ruta actual sin el idioma, por ejemplo "/producto/[slug]"...
  const pathname = usePathname();
  // ...y sus partes variables, por ejemplo { slug: "collar-marea" }
  const params = useParams();
  const target = { pathname, params };

  return (
    <Suspense fallback={<SwitcherList {...props} target={target} />}>
      <SwitcherWithQuery {...props} target={target} />
    </Suspense>
  );
}

/** Lo mismo, pero con lo que va detrás de «?» en la dirección. */
function SwitcherWithQuery({ target, ...props }: Props & { target: Target }) {
  const searchParams = useSearchParams();
  const query = Object.fromEntries(searchParams.entries());

  return <SwitcherList {...props} target={{ ...target, query }} />;
}

/** La lista «ES · EN» en sí. */
function SwitcherList({ className, variant = "short", target }: Props & { target: Target }) {
  const t = useTranslations("language");
  const currentLocale = useLocale();

  return (
    <ul className={`${styles.switcher} ${className ?? ""}`} aria-label={t("label")}>
      {routing.locales.map((locale) => {
        const label = variant === "short" ? locale.toUpperCase() : t(locale);
        const isCurrent = locale === currentLocale;

        return (
          <li key={locale} className={styles.item}>
            {isCurrent ? (
              // El idioma actual no es un enlace: solo se marca
              <span className={styles.current} aria-current="true" lang={locale}>
                {label}
              </span>
            ) : (
              <Link
                // @ts-expect-error -- pathname y params vienen de la página actual, así que siempre encajan
                href={target}
                locale={locale}
                className={styles.link}
                lang={locale}
                hrefLang={locale}
                aria-label={t("switchTo", { language: t(locale) })}
              >
                {label}
              </Link>
            )}
          </li>
        );
      })}
    </ul>
  );
}
