// Tarjeta de una colección en /colecciones: foto, nombre, número de piezas y «Descubrir».
// Toda la tarjeta es un solo enlace a la colección.
import Image from "next/image";
import { useTranslations } from "next-intl";

import { Link } from "@/i18n/navigation";
import type { Collection } from "@/lib/types";

import styles from "./CollectionCard.module.css";

// 1 columna en móvil, 2 en tablet y 3 en PC
const SIZES = "(min-width: 900px) 360px, (min-width: 600px) 50vw, 100vw";

export default function CollectionCard({ collection }: { collection: Collection }) {
  const t = useTranslations("catalog");

  return (
    <Link
      href={{ pathname: "/colecciones/[slug]", params: { slug: collection.slug } }}
      className={styles.card}
    >
      <div className={styles.media}>
        {collection.image && (
          <Image
            src={collection.image.url}
            alt={collection.image.alt}
            fill
            sizes={SIZES}
            className={styles.image}
          />
        )}
      </div>
      <h2 className={styles.name}>{collection.name}</h2>
      <p className={styles.count}>{t("piecesCount", { count: collection.product_count })}</p>
      <span className={styles.discover} aria-hidden="true">
        {t("discover")}
      </span>
    </Link>
  );
}
