// Cabecera de la tienda, blanca y fija arriba (inspirada en Bulgari).
//
// PC y tablet: ☰ Menú ............ NAHLUU ............ 🔍  👜  ES · EN
// Móvil:       ☰ Menú ........... NAHLUU ............... 🔍  👜
//              (en el móvil el idioma está dentro del menú)
//
// Es un componente de servidor: pide a la API las categorías y colecciones
// y se las pasa al menú, que es la parte interactiva.
import { getTranslations } from "next-intl/server";

import CartButton from "@/components/cart/CartButton";
import { SearchIcon } from "@/components/icons";
import { Link } from "@/i18n/navigation";
import { getCategories, getCollections } from "@/lib/catalog";

import styles from "./Header.module.css";
import LanguageSwitcher from "./LanguageSwitcher";
import MainMenu from "./MainMenu";
import type { NavData } from "./nav-data";

export default async function Header({ locale }: { locale: string }) {
  const t = await getTranslations({ locale, namespace: "header" });
  const tCommon = await getTranslations({ locale, namespace: "common" });
  const navData = await getNavData(locale);

  return (
    <header className={styles.header}>
      <div className={styles.row}>
        <div className={styles.left}>
          <MainMenu data={navData} />
        </div>

        <Link href="/" className={styles.logo} aria-label={tCommon("home")}>
          NAHLUU
        </Link>

        {/* Orden: lupa, cesta e idioma */}
        <div className={styles.right}>
          <Link href="/buscar" className={styles.search}>
            <SearchIcon />
            {/* Solo se ve la lupa; el texto es para los lectores de pantalla */}
            <span className="sr-only">{t("search")}</span>
          </Link>
          <CartButton />
          <LanguageSwitcher className={styles.language} />
        </div>
      </div>
    </header>
  );
}

/** Junta los datos del menú. Si la API falla, el menú sale sin categorías ni colecciones. */
async function getNavData(locale: string): Promise<NavData> {
  const [categories, collections] = await Promise.all([
    getCategories(locale),
    getCollections(locale),
  ]);

  return {
    categories: categories.map(({ slug, name }) => ({ slug, name })),
    collections: collections.map(({ slug, name }) => ({ slug, name })),
  };
}
