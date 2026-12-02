// Cabecera de la tienda (PC y móvil).
//
// PC:    Buscar ............ NAHLUU ............ ES · EN  👜
//                Tienda ▾ · Colecciones ▾ · Nuestra historia · Cuidados
// Móvil: ☰ 🔍 ............... NAHLUU ...................... 👜
//
// Es un componente de servidor: pide a la API las categorías y colecciones
// para los menús y se las pasa a las partes interactivas (menús).
import { getTranslations } from "next-intl/server";

import CartButton from "@/components/cart/CartButton";
import { SearchIcon } from "@/components/icons";
import { siteConfig } from "@/config/site";
import { Link } from "@/i18n/navigation";
import { getCategories, getCollections, getFirstProductOfCategory } from "@/lib/catalog";

import DesktopNav from "./DesktopNav";
import styles from "./Header.module.css";
import LanguageSwitcher from "./LanguageSwitcher";
import MobileMenu from "./MobileMenu";
import type { NavCard, NavData } from "./nav-data";

// Cuántas fotos caben en cada panel del menú
const MAX_CARDS = 2;

export default async function Header({ locale }: { locale: string }) {
  const t = await getTranslations({ locale, namespace: "header" });
  const tCommon = await getTranslations({ locale, namespace: "common" });
  const navData = await getNavData(locale);

  return (
    <header className={styles.header}>
      <div className={styles.topRow}>
        <div className={styles.left}>
          <MobileMenu data={navData} instagramUrl={siteConfig.instagramUrl} />
          <Link href="/buscar" className={styles.search}>
            <SearchIcon size={15} />
            <span className={styles.searchLabel}>{t("search")}</span>
          </Link>
        </div>

        <Link href="/" className={styles.logo} aria-label={tCommon("home")}>
          NAHLUU
        </Link>

        <div className={styles.right}>
          <LanguageSwitcher className={styles.language} />
          <CartButton />
        </div>
      </div>

      <DesktopNav data={navData} />
    </header>
  );
}

/** Junta los datos de los menús. Si la API falla, los menús salen sin categorías ni fotos. */
async function getNavData(locale: string): Promise<NavData> {
  const [categories, collections] = await Promise.all([
    getCategories(locale),
    getCollections(locale),
  ]);

  // Foto de cada categoría: la de su primera pieza
  const firstProducts = await Promise.all(
    categories
      .slice(0, MAX_CARDS)
      .map((category) => getFirstProductOfCategory(locale, category.slug)),
  );
  const categoryCards: NavCard[] = categories.slice(0, MAX_CARDS).flatMap((category, index) => {
    const image = firstProducts[index]?.image;
    return image ? [{ slug: category.slug, name: category.name, image }] : [];
  });

  // Foto de cada colección: su foto de portada
  const collectionCards: NavCard[] = collections
    .flatMap((collection) =>
      collection.image
        ? [{ slug: collection.slug, name: collection.name, image: collection.image }]
        : [],
    )
    .slice(0, MAX_CARDS);

  return {
    categories: categories.map(({ slug, name }) => ({ slug, name })),
    categoryCards,
    collections: collections.map(({ slug, name }) => ({ slug, name })),
    collectionCards,
  };
}
