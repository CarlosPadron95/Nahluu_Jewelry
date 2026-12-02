"use client";

// Selector de idioma: «ES · EN».
// Lleva a la MISMA página en el otro idioma (de /es/tienda a /en/shop, por ejemplo).
import { useLocale, useTranslations } from "next-intl";
import { useParams } from "next/navigation";

import { Link, usePathname } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";

import styles from "./LanguageSwitcher.module.css";

type Props = {
  className?: string;
  // "short" = ES · EN (cabecera) | "long" = Español · English (menú móvil y pie)
  variant?: "short" | "long";
};

export default function LanguageSwitcher({ className, variant = "short" }: Props) {
  const t = useTranslations("language");
  const currentLocale = useLocale();
  // Ruta actual sin el idioma, por ejemplo "/producto/[slug]"...
  const pathname = usePathname();
  // ...y sus partes variables, por ejemplo { slug: "collar-marea" }
  const params = useParams();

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
                href={{ pathname, params }}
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
