// «La colección» de la portada: las piezas destacadas en una rejilla.
import { useTranslations } from "next-intl";

import ProductCard from "@/components/product/ProductCard";
import { Link } from "@/i18n/navigation";
import type { ProductCard as ProductCardData } from "@/lib/types";

import styles from "./FeaturedProducts.module.css";

// Ancho de cada foto: 2 columnas en móvil, 3 en tablet y 6 en PC
const CARD_SIZES = "(min-width: 1100px) 200px, (min-width: 600px) 33vw, 50vw";

export default function FeaturedProducts({ products }: { products: ProductCardData[] }) {
  const t = useTranslations("home");

  return (
    <section className={styles.section} aria-labelledby="la-coleccion">
      <p className={styles.eyebrow}>{t("collectionEyebrow")}</p>
      <h2 id="la-coleccion" className={styles.title}>
        {t("collectionTitle")}
      </h2>

      {/* Si la API falla o aún no hay piezas, un mensaje en vez de una rejilla vacía */}
      {products.length > 0 ? (
        <ul className={styles.grid}>
          {products.map((product) => (
            <li key={product.slug} className={styles.item}>
              <ProductCard product={product} sizes={CARD_SIZES} />
            </li>
          ))}
        </ul>
      ) : (
        <p className={styles.empty}>{t("collectionEmpty")}</p>
      )}

      <Link href="/tienda" className={styles.viewAll}>
        {t("viewShop")}
      </Link>
    </section>
  );
}
